import {
  CanActivate,
  ExecutionContext,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { TurnstileService } from './turnstile.service';

export const TURNSTILE_SKIP_IF_AUTH_KEY = 'turnstile:skipIfAuthenticated';

/**
 * When applied to a route that runs OptionalJwtAuthGuard before TurnstileGuard,
 * authenticated administrators bypass Turnstile verification.
 */
export const TurnstileSkipIfAuthenticated = () =>
  SetMetadata(TURNSTILE_SKIP_IF_AUTH_KEY, true);

@Injectable()
export class TurnstileGuard implements CanActivate {
  constructor(
    private readonly turnstileService: TurnstileService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!this.turnstileService.isEnabled()) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request & { user?: any }>();

    const skipIfAuth = this.reflector.getAllAndOverride<boolean>(
      TURNSTILE_SKIP_IF_AUTH_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (skipIfAuth && request.user) {
      return true;
    }

    await this.turnstileService.verifyRequest(request);
    return true;
  }
}
