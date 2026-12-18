import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// In dev this file lives in src/lib/ and in the tsdown build it is bundled
// into dist-cli/cli.mjs, so walk up until pnpm-workspace.yaml instead of
// relying on a fixed relative depth.
function findRoot(start: string): string {
  let dir = start
  let parent = path.dirname(dir)
  while (parent !== dir) {
    if (fs.existsSync(path.join(dir, 'pnpm-workspace.yaml'))) {
      return dir
    }
    dir = parent
    parent = path.dirname(dir)
  }
  return start
}

export const ROOT = findRoot(path.dirname(fileURLToPath(import.meta.url)))
export const APPS_DIR = path.join(ROOT, 'apps')
export const INJECT_DIR = path.join(APPS_DIR, 'inject')
export const DIST_DIR = path.join(ROOT, 'dist')
export const STATE_FILE = path.join(DIST_DIR, 'state.json')
export const APPLICATIONS_DIR = '/Applications'
export const PAKE_SCHEMA =
  'https://raw.githubusercontent.com/tw93/Pake/main/schema/pake.schema.json'
export const PAKE_BIN = path.join(ROOT, 'node_modules', '.bin', 'pake')
