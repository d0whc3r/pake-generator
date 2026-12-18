import { defineCommand } from 'citty'
import { assertKnownFlags, CliError, resolveIO } from '../lib/cli-io'
import { installApp } from '../lib/pake'
import { bumpAppVersion } from '../lib/registry'
import { parseIds } from '../lib/version'

const args = {
  apps: {
    default: '',
    description: 'Comma-separated IDs',
    required: false,
    type: 'positional',
  },
  debug: {
    default: false,
    description: 'Debug build with verbose output',
    type: 'boolean',
  },
  release: {
    default: 'patch',
    description: 'patch | minor | major | explicit x.y.z version',
    type: 'string',
  },
} as const

export function updateAppIds(
  ids: string[],
  options: { debug: boolean; log: (msg: string) => void; release: string },
): void {
  for (const id of ids) {
    const app = bumpAppVersion(id, options.release, options.log)
    installApp(app, { debug: options.debug, log: options.log })
  }
}

export default defineCommand({
  args,
  meta: {
    description: 'bump + build + install in a single step',
    name: 'update',
  },
  run({ args: parsed, data, rawArgs }) {
    assertKnownFlags(rawArgs, args)
    const io = resolveIO(data)
    const ids = parseIds(parsed.apps)
    if (ids.length === 0) {
      throw new CliError('give at least one id: update telegram,slack (or use `update-all`)')
    }
    updateAppIds(ids, { debug: parsed.debug, log: io.log, release: parsed.release })
  },
})
