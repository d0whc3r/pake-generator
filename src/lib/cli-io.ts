import type { ArgsDef } from 'citty'

export interface CliIO {
  log: (msg: string) => void
  warn: (msg: string) => void
}

export const defaultIO: CliIO = {
  log: (msg) => console.log(msg),
  warn: (msg) => console.warn(msg),
}

export class CliError extends Error {
  readonly exitCode: number

  constructor(message: string, exitCode = 1) {
    super(message)
    this.name = 'CliError'
    this.exitCode = exitCode
  }
}

function isCliIO(value: unknown): value is CliIO {
  return (
    typeof value === 'object' &&
    value !== null &&
    'log' in value &&
    typeof value.log === 'function' &&
    'warn' in value &&
    typeof value.warn === 'function'
  )
}

export function resolveIO(data: unknown): CliIO {
  return isCliIO(data) ? data : defaultIO
}

export function assertKnownFlags(rawArgs: string[], argsDef: ArgsDef): void {
  const known = new Set<string>(['help', 'h', 'version', 'v'])
  for (const [name, def] of Object.entries(argsDef)) {
    if (def.type === 'positional') {
      continue
    }
    known.add(name)
    if (def.type === 'boolean') {
      known.add(`no-${name}`)
    }
    if ('alias' in def) {
      if (typeof def.alias === 'string') {
        known.add(def.alias)
      } else if (Array.isArray(def.alias)) {
        for (const alias of def.alias) {
          known.add(alias)
        }
      }
    }
  }

  for (const token of rawArgs) {
    if (token === '--') {
      break
    }
    if (token.startsWith('--')) {
      const flag = token.slice(2).split('=')[0]
      if (!known.has(flag)) {
        throw new CliError(`unknown flag: --${flag}`, 2)
      }
    } else if (token.startsWith('-') && token.length > 1) {
      const flag = token.slice(1).split('=')[0]
      if (!known.has(flag)) {
        throw new CliError(`unknown flag: -${flag}`, 2)
      }
    }
  }
}
