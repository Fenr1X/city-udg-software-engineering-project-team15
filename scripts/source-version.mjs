// Version metadata for both a Git working tree and an extracted submission ZIP.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export function sourceVersion() {
  const root = fileURLToPath(new URL('../', import.meta.url))
  if (existsSync(new URL('../.git', import.meta.url))) {
    try {
      return execFileSync('git', ['rev-parse', 'HEAD'], {
        cwd: root, encoding: 'utf8', windowsHide: true,
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim()
    } catch { /* Fall back to archive metadata if Git is unavailable. */ }
  }
  try {
    const manifest = JSON.parse(readFileSync(new URL('../package-manifest.json', import.meta.url), 'utf8'))
    if (/^[a-f0-9]{40,64}$/i.test(manifest.baseCommit)) return manifest.baseCommit
  } catch { /* An unpackaged source directory may have no manifest. */ }
  return 'unversioned-source-archive'
}
