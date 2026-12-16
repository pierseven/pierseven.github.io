import assert from 'node:assert/strict';
import test from 'node:test';
import { readDiagnostics, formatDiagnostics } from '../support-diagnostics.js';

test('reads only the expected diagnostic values and formats them on one line', () => {
  const values = readDiagnostics('#v=1.2.3%2Btest&b=42&os=26.1.0&arch=arm64');
  assert.equal(formatDiagnostics(values), 'ChatDock 1.2.3+test (42) · macOS 26.1.0 · Apple Silicon');
  assert.equal(formatDiagnostics(readDiagnostics('#v=1.2.3&b=1.2.3&arch=x86_64')), 'ChatDock 1.2.3 · x86_64');
  assert.equal(formatDiagnostics(readDiagnostics('')), '');
});

test('rejects unknown, repeated, malformed and oversized diagnostic fragments', () => {
  for (const fragment of [
    '#v=1.2.3&other=1',
    '#arch=arm64&arch=x86_64',
    '#v=%3Cimg%3E',
    '#v=%ZZ',
    '#os=0.1.2.3',
    '#arch=x64',
    '#b=' + '1'.repeat(33),
    '#v=1.2.3&' + 'x'.repeat(512),
  ]) assert.equal(readDiagnostics(fragment).size, 0, fragment);
});
