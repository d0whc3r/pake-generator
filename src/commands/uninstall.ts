import { defineCommand } from 'citty'
import { assertKnownFlags, CliError, resolveIO } from '../lib/cli-io'
import { uninstallApp } from '../lib/pake'
import { selectApps } from '../lib/registry'
import { parseIds } from '../lib/version'

const args = {
  apps: {
    description: 'Comma-separated IDs',
    required: true,
    type: 'positional',
  },
} as const

export default defineCommand({
  args,
  meta: {
    description: 'Remove the .app bundles from /Applications',
    name: 'uninstall',
  },
  run({ args: parsed, data, rawArgs }) {
    assertKnownFlags(rawArgs, args)
    const io = resolveIO(data)
    const ids = parseIds(parsed.apps)
    if (ids.length === 0) {
      throw new CliError('give at least one id: uninstall telegram,slack')
    }
    for (const app of selectApps(ids)) {
      uninstallApp(app, io.log)
    }
  },
})
