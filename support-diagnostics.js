const patterns = new Map([
  ['v', /^[0-9]+\.[0-9]+\.[0-9]+(?:[-+][a-zA-Z0-9.-]+)*$/],
  ['b', /^[a-zA-Z0-9][a-zA-Z0-9.-]*$/],
  ['os', /^[0-9]{1,3}(?:\.[0-9]{1,3}){1,2}$/],
  ['arch', /^(arm64|x86_64)$/],
]);

export function readDiagnostics(fragment) {
  const values = new Map();
  if (fragment.length > 512) return values;
  for (const [key, value] of new URLSearchParams(fragment.replace(/^#/, ''))) {
    if (values.has(key) || value.length > 32 || !patterns.get(key)?.test(value)) return new Map();
    values.set(key, value);
  }
  return values;
}

export function formatDiagnostics(values) {
  const version = values.get('v');
  const build = values.get('b');
  const os = values.get('os');
  const architecture = values.get('arch');
  return [
    version && ('ChatDock ' + version + (build && build !== version ? ' (' + build + ')' : '')),
    os && 'macOS ' + os,
    architecture === 'arm64' ? 'Apple Silicon' : architecture,
  ].filter(Boolean).join(' · ');
}
