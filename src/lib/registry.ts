import fs from 'node:fs'
import path from 'node:path'
import { APPS_DIR } from './paths'
import { bumpVersion } from './version'

/** Pake config (tw93/Pake schema) plus our own appVersion field. */
export interface PakeConfig {
  $schema?: string
  appVersion?: string
  url: string
  name: string
  identifier?: string
  [option: string]: unknown
}

export interface AppEntry extends PakeConfig {
  id: string
}

export function appVersion(app: PakeConfig): string {
  return app.appVersion ?? '1.0.0'
}

export function appFile(id: string, dir: string = APPS_DIR): string {
  return path.join(dir, `${id}.json`)
}

export function listAppIds(dir: string = APPS_DIR): string[] {
  if (!fs.existsSync(dir)) {
    return []
  }
  return fs
    .readdirSync(dir)
    .filter((entry) => entry.endsWith('.json'))
    .toSorted()
    .map((entry) => path.basename(entry, '.json'))
}

export function readApp(id: string, dir: string = APPS_DIR): AppEntry {
  const file = appFile(id, dir)
  if (!fs.existsSync(file)) {
    throw new Error(
      `app "${id}" does not exist in apps/ (use \`pnpm pake list\` to see the registered ones)`,
    )
  }
  let config: unknown
  try {
    config = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`could not parse ${file}: ${detail}`, { cause: error })
  }
  if (!isPakeConfig(config)) {
    throw new Error(`app "${id}" is not a valid config (missing "url" or "name")`)
  }
  return { id, ...config }
}

function isPakeConfig(value: unknown): value is PakeConfig {
  return (
    typeof value === 'object' &&
    value !== null &&
    'url' in value &&
    typeof value.url === 'string' &&
    'name' in value &&
    typeof value.name === 'string'
  )
}

export function writeApp(app: AppEntry, dir: string = APPS_DIR): void {
  const { id, ...config } = app
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(appFile(id, dir), `${JSON.stringify(config, null, 2)}\n`)
}

export function selectApps(ids: string[], dir: string = APPS_DIR): AppEntry[] {
  if (ids.length > 0) {
    return ids.map((id) => readApp(id, dir))
  }
  const all = listAppIds(dir)
  if (all.length === 0) {
    throw new Error('no apps in apps/; add one with `pnpm pake add <url> --name "Name"`')
  }
  return all.map((id) => readApp(id, dir))
}

export function bumpAppVersion(
  id: string,
  release: string,
  log: (msg: string) => void,
  dir: string = APPS_DIR,
): AppEntry {
  const app = readApp(id, dir)
  const previous = appVersion(app)
  app.appVersion = bumpVersion(previous, release)
  writeApp(app, dir)
  log(`OK ${id}: v${previous} -> v${app.appVersion}`)
  return app
}
