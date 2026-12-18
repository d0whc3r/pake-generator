import fs from 'node:fs'
import path from 'node:path'
import { STATE_FILE } from './paths'

export interface BuildState {
  version: string
  bundle: string
  builtAt: string
}

export type State = Record<string, BuildState | undefined>

export function readState(file: string = STATE_FILE): State {
  if (!fs.existsSync(file)) {
    return {}
  }
  let state: unknown
  try {
    state = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`could not parse build state ${file}: ${detail}`, { cause: error })
  }
  if (!isState(state)) {
    throw new Error(`the state in ${file} does not have the expected format`)
  }
  return state
}

function isBuildState(value: unknown): value is BuildState {
  return (
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    typeof value.version === 'string' &&
    'bundle' in value &&
    typeof value.bundle === 'string' &&
    'builtAt' in value &&
    typeof value.builtAt === 'string'
  )
}

function isState(value: unknown): value is State {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }
  return Object.values(value).every(isBuildState)
}

export function writeState(state: State, file: string = STATE_FILE): void {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, `${JSON.stringify(state, null, 2)}\n`)
}
