import fs from 'node:fs';
import path from 'node:path';

const IGNORE_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', 'coverage']);
const CORE_STATUS = ['200', '201', '204', '400', '401', '403', '404', '409', '422', '429', '500'];

function read(file) { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } }
function rel(root, file) { return path.relative(root, file).replaceAll(path.sep, '/'); }
function has(text, regex) { return regex.test(text); }

export function walkFiles(root, limit = 2000) {
  const out = [];
  const stack = [root];
  while (stack.length && out.length < limit) {
    const current = stack.pop();
    let entries = [];
    try { entries = fs.readdirSync(current, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (!IGNORE_DIRS.has(entry.name)) stack.push(full);
      } else if (entry.isFile()) out.push(full);
    }
  }
  return out;
}

export function extractStatusCodes(text) {
  const codes = [];
  for (const m of String(text).matchAll(/\b([1-5][0-9]{2})\b/g)) codes.push(m[1]);
  return [...new Set(codes)].sort();
}

export function auditStatusCodeMap(rootDir, options = {}) {
  const profile = options.profile || 'basic';
  const root = path.resolve(rootDir || '.');
  const errors = [];
  const warnings = [];
  const notes = [];
  if (!fs.existsSync(root)) return { ok: false, profile, grade: 'F', score: 0, files: [], statusCodes: [], errors: ['Target directory does not exist.'], warnings, notes };

  const files = walkFiles(root).filter(f => /\.(md|mdx|txt|json|ya?ml)$/i.test(f));
  const docs = files.filter(f => /(api|error|status|response|openapi|swagger|reference|docs?)/i.test(rel(root, f)) || /\b(status code|error code|HTTP [1-5][0-9]{2})\b/i.test(read(f)));
  const corpus = docs.map(read).join('\n');
  const statusCodes = extractStatusCodes(corpus);

  if (docs.length === 0) errors.push('No API status/error documentation found.');
  if (statusCodes.length === 0) errors.push('No HTTP status codes found.');
  if (!statusCodes.some(c => c.startsWith('2'))) errors.push('Missing documented success status codes.');
  if (!statusCodes.some(c => c.startsWith('4'))) errors.push('Missing documented client error status codes.');
  if (!statusCodes.some(c => c.startsWith('5'))) warnings.push('Missing documented server error status codes.');
  if (!has(corpus, /\b(error code|code\s*[:|]|ERR_[A-Z0-9_]+|error\.code|machine-readable)\b/i)) errors.push('Missing stable machine-readable error codes.');
  if (!has(corpus, /\b(401|unauthorized|authentication|invalid token|missing token)\b/i)) warnings.push('Missing 401/authentication response documentation.');
  if (!has(corpus, /\b(403|forbidden|permission|authorization|scope)\b/i)) warnings.push('Missing 403/authorization response documentation.');
  if (!has(corpus, /\b(429|rate limit|too many requests|retry-after|backoff)\b/i)) warnings.push('Missing 429/rate-limit response documentation.');
  if (!has(corpus, /\b(retry|retry-after|backoff|idempotent|safe to retry|timeout)\b/i)) warnings.push('Missing retryability guidance.');
  if (!has(corpus, /\b(request id|request-id|trace id|correlation id|x-request-id)\b/i)) warnings.push('Missing request ID / trace ID support guidance.');
  if (!has(corpus, /\b(example|response body|json|curl|sample)\b/i)) errors.push('Missing example error response body.');
  if (!has(corpus, /\b(troubleshooting|common errors|debug|support|contact)\b/i)) warnings.push('Missing troubleshooting/support guidance.');
  if (/todo|tbd|fixme|placeholder|coming soon|\?\?\?/i.test(corpus)) warnings.push('Status/error docs contain placeholder text.');
  if (/\b(secret|token|api[_-]?key|password)\s*[:=]\s*['"]?[A-Za-z0-9_\-]{8,}/i.test(corpus)) errors.push('Secret-like value appears in status/error docs.');

  if (profile === 'strict') {
    const missingCore = CORE_STATUS.filter(c => !statusCodes.includes(c));
    if (missingCore.length) warnings.push(`Strict profile missing common status codes: ${missingCore.join(', ')}`);
    if (!has(corpus, /\b(validation|field error|invalid request|422|400)\b/i)) warnings.push('Strict profile expects validation/field error documentation.');
    if (!has(corpus, /\b(schema|OpenAPI|application\/json|content-type|headers)\b/i)) warnings.push('Strict profile expects schema/content-type/header details.');
    if (!has(corpus, /\b(localization|i18n|user-facing|developer message|message)\b/i)) notes.push('No localization/user-facing vs developer-message guidance found.');
  }

  const score = Math.max(0, Math.min(100, 100 - errors.length * 20 - warnings.length * 6));
  const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';
  return { ok: errors.length === 0 && (!options.failOnWarning || warnings.length === 0), profile, grade, score, files: docs.map(f => rel(root, f)), statusCodes, errors, warnings, notes };
}

export function formatReport(report, format = 'text') {
  if (format === 'json') return JSON.stringify(report, null, 2);
  if (format === 'markdown') return [
    '# Status Code Map Doctor Report', '',
    `**Grade:** ${report.grade} (${report.score}/100)`,
    `**Files:** ${report.files.join(', ') || 'None'}`,
    `**Status codes:** ${report.statusCodes.join(', ') || 'None'}`, '',
    '## Errors', ...(report.errors.length ? report.errors : ['None']).map(x => `- ${x}`), '',
    '## Warnings', ...(report.warnings.length ? report.warnings : ['None']).map(x => `- ${x}`), '',
    '## Notes', ...(report.notes.length ? report.notes : ['None']).map(x => `- ${x}`)
  ].join('\n');
  return [
    `Status Code Map Doctor: ${report.errors.length ? 'needs work' : 'ok'}`,
    `Profile: ${report.profile}`,
    `Grade: ${report.grade}`,
    `Score: ${report.score}/100`,
    `Files: ${report.files.join(', ') || 'None'}`,
    `Status codes: ${report.statusCodes.join(', ') || 'None'}`,
    `Errors: ${report.errors.length}`,
    ...report.errors.map(x => `  ✖ ${x}`),
    `Warnings: ${report.warnings.length}`,
    ...report.warnings.map(x => `  ⚠ ${x}`),
    ...report.notes.map(x => `  ℹ ${x}`)
  ].join('\n');
}
