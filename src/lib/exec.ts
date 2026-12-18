import { spawnSync, type SpawnSyncOptions } from 'node:child_process'

export function run(cmd: string, args: string[], options: SpawnSyncOptions = {}): boolean {
  const result = spawnSync(cmd, args, { stdio: 'inherit', ...options })
  if (result.error) {
    throw new Error(`could not run "${cmd}": ${result.error.message}`)
  }
  return result.status === 0
}
