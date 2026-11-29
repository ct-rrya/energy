import {
  Injectable,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const VERIFY_TIMEOUT_MS = 5000;

interface TurnstileVerifyResponse {
  success: boolean;
  hostname?: string;
  action?: string;
  'error-codes'?: string[];
}

@Injectable()
export class TurnstileService {
  private readonly logger = new Logger(TurnstileService.name);

  constructor(private readonly configService: ConfigService) {}

  isEnabled(): boolean {
    const raw =
      this.configService.get<string | boolean>('TURNSTILE_ENABLED') ??
      process.env.TURNSTILE_ENABLED;
    if (typeof raw === 'boolean') return raw;
    return String(raw || '').toLowerCase() === 'true';
  }

  private getSecretKey(): string {
    return (
      this.configService.get<string>('TURNSTILE_SECRET_KEY') ||
      process.env.TURNSTILE_SECRET_KEY ||
      ''
    ).trim();
  }

  private getAllowedHostnames(): string[] {
    const raw =
      this.configService.get<string>('TURNSTILE_ALLOWED_HOSTNAMES') ||
      process.env.TURNSTILE_ALLOWED_HOSTNAMES ||
      '';
    return raw
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean);
  }

  extractTokenFromRequest(req: Request): string | undefined {
    const header = req?.headers?.['x-turnstile-token'];
    if (Array.isArray(header)) {
      return header[0]?.trim() || undefined;
    }
    if (typeof header === 'string') {
      return header.trim() || undefined;
    }
    return undefined;
  }

  extractRemoteIp(req: Request): string | undefined {
    const cfIp = req?.headers?.['cf-connecting-ip'];
    if (cfIp) {
      const ip = Array.isArray(cfIp) ? cfIp[0] : cfIp;
      if (ip && ip.trim()) {
        return ip.trim();
      }
    }
    return req?.ip || req?.socket?.remoteAddress || undefined;
  }

  async verifyRequest(req: Request): Promise<void> {
    if (!this.isEnabled()) {
      return;
    }
    const token = this.extractTokenFromRequest(req);
    const remoteIp = this.extractRemoteIp(req);
    await this.verifyToken(token, remoteIp);
  }

  async verifyToken(
    token: string | undefined,
    remoteIp?: string,
  ): Promise<void> {
    if (!this.isEnabled()) {
      return;
    }

    const secretKey = this.getSecretKey();
    if (!secretKey) {
      this.logger.error(
        'TURNSTILE_ENABLED is true but TURNSTILE_SECRET_KEY is not configured',
      );
      throw new ForbiddenException(
        'Human verification is temporarily unavailable. Please contact an administrator.',
      );
    }

    if (!token || !token.trim()) {
      throw new ForbiddenException(
        'Human verification required. Please complete the verification check and try again.',
      );
    }

    const body = new URLSearchParams();
    body.append('secret', secretKey);
    body.append('response', token.trim());
    if (remoteIp) {
      body.append('remoteip', remoteIp);
    }

    let data: TurnstileVerifyResponse;
    try {
      const response = await fetch(TURNSTILE_VERIFY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
        signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
      });

      if (!response.ok) {
        this.logger.warn(
          `Cloudflare Turnstile verification HTTP error: ${response.status}`,
        );
        throw new ForbiddenException(
          'Human verification failed. Please try again.',
        );
      }

      data = (await response.json()) as TurnstileVerifyResponse;
    } catch (error: any) {
      if (error instanceof ForbiddenException) {
        throw error;
      }
      this.logger.warn(
        `Cloudflare Turnstile verification request failed: ${error?.message || 'unknown error'}`,
      );
      throw new ForbiddenException(
        'Human verification could not be completed. Please try again.',
      );
    }

    if (!data?.success) {
      this.logger.warn(
        `Cloudflare Turnstile rejected token: ${(data?.['error-codes'] || []).join(', ') || 'unknown'}`,
      );
      throw new ForbiddenException(
        'Human verification failed or expired. Please try again.',
      );
    }

    const allowedHostnames = this.getAllowedHostnames();
    if (allowedHostnames.length > 0) {
      const returnedHost = (data.hostname || '').toLowerCase();
      if (!returnedHost || !allowedHostnames.includes(returnedHost)) {
        this.logger.warn(
          `Cloudflare Turnstile hostname mismatch: got "${returnedHost}"`,
        );
        throw new ForbiddenException(
          'Human verification failed for this domain. Please refresh and try again.',
        );
      }
    }
  }
}
