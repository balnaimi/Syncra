import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export function makeTempDir(prefix = 'syncra-test-'): string {
  return mkdtempSync(join(tmpdir(), prefix))
}

export function removeTempDir(directory: string): void {
  rmSync(directory, { recursive: true, force: true })
}
