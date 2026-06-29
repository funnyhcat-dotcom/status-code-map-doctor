import test from 'node:test';
import assert from 'node:assert/strict';
import { auditStatusCodeMap, extractStatusCodes, formatReport, walkFiles } from '../src/index.js';

test('extracts status codes', () => {
  assert.deepEqual(extractStatusCodes('200 OK, 404 missing, 429 retry, 500 error'), ['200', '404', '429', '500']);
});

test('walks files', () => {
  const files = walkFiles('examples/good');
  assert.ok(files.some(f => f.endsWith('API_ERRORS.md')));
});

test('passes strict good docs', () => {
  const report = auditStatusCodeMap('examples/good', { profile: 'strict', failOnWarning: true });
  assert.equal(report.ok, true);
  assert.equal(report.grade, 'A');
  assert.ok(report.statusCodes.includes('429'));
});

test('fails bad docs', () => {
  const report = auditStatusCodeMap('examples/bad', { profile: 'basic' });
  assert.equal(report.ok, false);
  assert.match(report.errors.join('\n'), /No HTTP status codes/);
  assert.match(report.errors.join('\n'), /success status codes/);
});

test('formats reports', () => {
  const report = auditStatusCodeMap('examples/good');
  assert.doesNotThrow(() => JSON.parse(formatReport(report, 'json')));
  assert.match(formatReport(report, 'markdown'), /Status Code Map Doctor Report/);
});
