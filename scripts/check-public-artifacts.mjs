import fs from 'node:fs';
import path from 'node:path';

const publicDir = path.resolve(process.cwd(), 'public');
// The only archive intentionally shipped publicly is the standalone Android
// UI starter kit. Full application/backend source archives must live outside
// the Vite public tree and be served only by an authenticated route if needed.
const allowedPublicArchives = new Set(['codeland-android-kotlin-ui.zip']);
const blockedExtensions = new Set(['.pem', '.key', '.p12', '.pfx', '.keystore', '.jks', '.sqlite', '.db', '.dump']);
const blockedExactNames = new Set([
  'codeland-backend-phase1.zip',
  'codeland-modified-review-package.zip',
  'codeland-android-review-package.zip',
  'codeland-backend-security-source.zip',
  'codeland-android-auth-source.zip',
  'codeland-backend-secure-patched.zip',
  'codeland-android-secure-patched.zip',
]);
const blockedNamePatterns = [
  /^\.env(?:\..*)?$/i,
  /(?:review|source|security|credential|secret|backup|database|backend).*\.zip$/i,
  /.*\.(?:sql|bak|backup)$/i,
];

const findings = [];
function scan(directory) {
  if (!fs.existsSync(directory)) return;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      scan(fullPath);
      continue;
    }

    const name = entry.name.toLowerCase();
    const extension = path.extname(name);
    const isAllowedArchive = allowedPublicArchives.has(name);
    const blocked =
      blockedExactNames.has(name) ||
      blockedExtensions.has(extension) ||
      blockedNamePatterns.some((pattern) => pattern.test(name)) ||
      (extension === '.zip' && !isAllowedArchive);

    if (blocked) findings.push(path.relative(publicDir, fullPath));
  }
}

scan(publicDir);
if (findings.length) {
  console.error('[public-artifact-check] Refusing build: private source, credential, database, or backup artifacts exist under public/:');
  for (const file of findings) console.error(` - ${file}`);
  console.error('[public-artifact-check] Move private files outside public/. Only codeland-android-kotlin-ui.zip is allowlisted as a public archive.');
  process.exit(1);
}
console.log('[public-artifact-check] PASS: no blocked source/credential/database/backup artifacts found under public/.');
