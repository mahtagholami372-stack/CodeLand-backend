import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import type {
  AppRemoteConfig,
  CodeLandDatabase,
  CurriculumBundle,
  UserProfile,
} from '../../src/shared/codelandTypes.ts';

dotenv.config();

interface ExportCliOptions {
  sourceUrl: string;
  adminKey: string;
  outputPath?: string;
}

function parseArgs(argv: string[]): ExportCliOptions {
  let sourceUrl = (process.env.SOURCE_URL || '').trim();
  let adminKey = (process.env.CODELAND_ADMIN_API_KEY || '').trim();
  let outputPath: string | undefined;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--url' && argv[i + 1]) {
      sourceUrl = argv[i + 1].trim();
      i += 1;
    } else if (arg === '--admin-key' && argv[i + 1]) {
      adminKey = argv[i + 1].trim();
      i += 1;
    } else if (arg === '--out' && argv[i + 1]) {
      outputPath = path.resolve(process.cwd(), argv[i + 1]);
      i += 1;
    }
  }

  return { sourceUrl: sourceUrl.replace(/\/+$/, ''), adminKey, outputPath };
}

async function fetchJson<T>(url: string, headers?: Record<string, string>): Promise<T> {
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      ...(headers || {}),
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return (await res.json()) as T;
}

async function main() {
  const { sourceUrl, adminKey, outputPath } = parseArgs(process.argv.slice(2));
  if (!sourceUrl) {
    throw new Error(
      'Missing remote Cloud Run base URL. Pass --url https://<your-cloud-run-url> or set SOURCE_URL.'
    );
  }
  if (!adminKey) {
    throw new Error(
      'Missing admin key for GET /api/v1/users. Set CODELAND_ADMIN_API_KEY or pass --admin-key <key>.'
    );
  }

  console.log(`[export] Inspecting live CodeLand backend at ${sourceUrl}...`);
  const health = await fetchJson<{
    ok: boolean;
    stats?: {
      regionsCount: number;
      levelsCount: number;
      questionsCount: number;
      dailyTipsCount: number;
      usersCount: number;
    };
  }>(`${sourceUrl}/api/v1/health`);

  console.log('[export] Remote health stats:', JSON.stringify(health.stats ?? {}, null, 2));

  const [config, curriculum, usersPayload] = await Promise.all([
    fetchJson<AppRemoteConfig>(`${sourceUrl}/api/v1/config`),
    fetchJson<CurriculumBundle>(`${sourceUrl}/api/v1/curriculum`),
    fetchJson<{ users: Array<UserProfile & { levelTitle?: unknown }> }>(`${sourceUrl}/api/v1/users`, {
      'X-Admin-Key': adminKey,
    }),
  ]);

  const regions = curriculum.regions.map(({ levels: _levels, ...region }) => region);
  const levels = curriculum.regions.flatMap((r) => r.levels);

  const usersMap: Record<string, UserProfile> = {};
  for (const rawUser of usersPayload.users) {
    const { levelTitle: _ignored, ...cleanUser } = rawUser;
    usersMap[cleanUser.userId] = cleanUser;
  }

  const snapshot: CodeLandDatabase = {
    config,
    regions,
    levels,
    dailyTips: curriculum.dailyTips,
    dailyChallenges: curriculum.dailyChallenges,
    users: usersMap,
    tokens: {},
    purchases: [],
    payments: [],
    shares: [],
  };

  const backupsDir = path.resolve(process.cwd(), 'backups');
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const finalPath = outputPath ?? path.join(backupsDir, `cloudrun-export.${stamp}.json`);
  fs.writeFileSync(finalPath, JSON.stringify(snapshot, null, 2), 'utf8');

  console.log(`[export] Saved remote snapshot to: ${finalPath}`);
  console.log(
    `[export] Exported ${regions.length} regions, ${levels.length} levels, ${curriculum.dailyTips.length} daily tips, ${curriculum.dailyChallenges.length} daily challenges, and ${Object.keys(usersMap).length} users.`
  );
  console.warn(
    '[export] NOTE: Public HTTP endpoints intentionally omit passwordHash, active auth tokens, purchases, and share logs. ' +
      'If the running Cloud Run container holds live password users or purchase records not present in a local backup of data/codeland-db.json, ' +
      'extract the raw JSON file before restarting/redeploying that container, or note that password users will need to re-authenticate after cutover.'
  );
}

main().catch((err) => {
  console.error('[export] Failed:', err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
