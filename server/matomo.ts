import crypto from 'node:crypto';
import type { Request } from 'express';

export interface MatomoEventInput {
  category: string;
  action: string;
  name?: string;
  value?: number;
  userId?: string;
  screenPath?: string;
  actionName?: string;
  clientIp?: string;
  userAgent?: string;
}

export interface MatomoTrackResult {
  sent: boolean;
  reason?: 'matomo_not_configured' | 'invalid_input' | 'request_failed';
  statusCode?: number;
}

function sanitizeText(value: unknown, maxLen = 120): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\t\0]+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeScreenPath(value: unknown): string {
  const cleaned = sanitizeText(value, 160);
  if (!cleaned) return '/';
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

function resolveMatomoConfig(): {
  endpointUrl: string;
  siteId: string;
  tokenAuth: string;
} | null {
  const rawUrl = (process.env.MATOMO_URL || '').trim();
  const siteId = (process.env.MATOMO_SITE_ID || '').trim();
  const tokenAuth = (process.env.MATOMO_TOKEN_AUTH || '').trim();

  if (!rawUrl || !siteId || !/^\d+$/.test(siteId)) {
    return null;
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const basePath = parsed.pathname.replace(/\/+$/, '');
    const endpointUrl = `${parsed.origin}${basePath}/matomo.php`;
    return { endpointUrl, siteId, tokenAuth };
  } catch {
    return null;
  }
}

export function getMatomoStatus(): {
  enabled: boolean;
  siteId: string | null;
  tokenAuthConfigured: boolean;
} {
  const cfg = resolveMatomoConfig();
  if (!cfg) {
    return {
      enabled: false,
      siteId: null,
      tokenAuthConfigured: false,
    };
  }
  return {
    enabled: true,
    siteId: cfg.siteId,
    tokenAuthConfigured: cfg.tokenAuth.length > 0,
  };
}

export function extractClientMetadata(req: Request): {
  clientIp?: string;
  userAgent?: string;
} {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0]?.trim()
      : req.ip || undefined;
  const userAgent =
    typeof req.headers['user-agent'] === 'string'
      ? req.headers['user-agent'].slice(0, 240)
      : undefined;

  return {
    clientIp: rawIp || undefined,
    userAgent,
  };
}

export async function trackMatomoEvent(
  input: MatomoEventInput
): Promise<MatomoTrackResult> {
  const cfg = resolveMatomoConfig();
  if (!cfg) {
    return { sent: false, reason: 'matomo_not_configured' };
  }

  const category = sanitizeText(input.category, 80);
  const action = sanitizeText(input.action, 80);
  if (!category || !action) {
    return { sent: false, reason: 'invalid_input' };
  }

  const params = new URLSearchParams();
  params.set('idsite', cfg.siteId);
  params.set('rec', '1');
  params.set('apiv', '1');
  params.set('send_image', '0');
  params.set('rand', crypto.randomBytes(6).toString('hex'));
  params.set('e_c', category);
  params.set('e_a', action);

  const eventName = sanitizeText(input.name, 120);
  if (eventName) {
    params.set('e_n', eventName);
  }
  if (typeof input.value === 'number' && Number.isFinite(input.value)) {
    params.set('e_v', String(input.value));
  }

  const userId = sanitizeText(input.userId, 64);
  if (userId) {
    params.set('uid', userId);
  }

  const screenPath = sanitizeScreenPath(input.screenPath);
  params.set('url', `https://codeland.app${screenPath}`);
  params.set(
    'action_name',
    sanitizeText(input.actionName, 120) || `${category} / ${action}`
  );

  if (input.userAgent) {
    params.set('ua', sanitizeText(input.userAgent, 240));
  }
  if (cfg.tokenAuth) {
    params.set('token_auth', cfg.tokenAuth);
    if (input.clientIp) {
      params.set('cip', sanitizeText(input.clientIp, 64));
    }
  }

  try {
    const res = await fetch(cfg.endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
      signal: AbortSignal.timeout(3000),
    });

    return {
      sent: res.ok,
      statusCode: res.status,
      ...(res.ok ? {} : { reason: 'request_failed' as const }),
    };
  } catch {
    return { sent: false, reason: 'request_failed' };
  }
}

export function trackMatomoEventAsync(input: MatomoEventInput): void {
  void trackMatomoEvent(input).catch(() => {
    // Non-blocking analytics hook: never fail primary API requests
  });
}
