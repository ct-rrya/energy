import { ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TurnstileService } from './turnstile.service';

describe('TurnstileService', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  const createService = (values: Record<string, string | boolean | undefined>) => {
    const configService = {
      get: jest.fn((key: string) => values[key]),
    } as unknown as ConfigService;
    return new TurnstileService(configService);
  };

  it('skips verification when TURNSTILE_ENABLED is false', async () => {
    const fetchSpy = jest.fn();
    global.fetch = fetchSpy as unknown as typeof fetch;

    const service = createService({ TURNSTILE_ENABLED: 'false' });
    await expect(service.verifyToken(undefined)).resolves.toBeUndefined();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('fails closed when TURNSTILE_ENABLED is true but secret key is missing', async () => {
    const service = createService({
      TURNSTILE_ENABLED: 'true',
      TURNSTILE_SECRET_KEY: '',
    });

    await expect(service.verifyToken('some-token')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects missing token when enabled', async () => {
    const service = createService({
      TURNSTILE_ENABLED: 'true',
      TURNSTILE_SECRET_KEY: 'test-secret',
    });

    await expect(service.verifyToken('')).rejects.toThrow(ForbiddenException);
  });

  it('passes when Cloudflare siteverify returns success=true', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, hostname: 'ecostep.vercel.app' }),
    }) as unknown as typeof fetch;

    const service = createService({
      TURNSTILE_ENABLED: 'true',
      TURNSTILE_SECRET_KEY: 'test-secret',
      TURNSTILE_ALLOWED_HOSTNAMES: 'ecostep.vercel.app,localhost',
    });

    await expect(
      service.verifyToken('valid-token', '203.0.113.10'),
    ).resolves.toBeUndefined();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('rejects when Cloudflare siteverify returns success=false', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: false,
        'error-codes': ['invalid-input-response'],
      }),
    }) as unknown as typeof fetch;

    const service = createService({
      TURNSTILE_ENABLED: 'true',
      TURNSTILE_SECRET_KEY: 'test-secret',
    });

    await expect(service.verifyToken('bad-token')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects when hostname does not match TURNSTILE_ALLOWED_HOSTNAMES', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, hostname: 'evil.example.com' }),
    }) as unknown as typeof fetch;

    const service = createService({
      TURNSTILE_ENABLED: 'true',
      TURNSTILE_SECRET_KEY: 'test-secret',
      TURNSTILE_ALLOWED_HOSTNAMES: 'ecostep.vercel.app',
    });

    await expect(service.verifyToken('valid-token')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects gracefully when Cloudflare request throws', async () => {
    global.fetch = jest
      .fn()
      .mockRejectedValue(new Error('network down')) as unknown as typeof fetch;

    const service = createService({
      TURNSTILE_ENABLED: 'true',
      TURNSTILE_SECRET_KEY: 'test-secret',
    });

    await expect(service.verifyToken('valid-token')).rejects.toThrow(
      ForbiddenException,
    );
  });
});
