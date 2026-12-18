import { defineCommand } from 'citty'
import { assertKnownFlags, resolveIO } from '../lib/cli-io'
import { installApp } from '../lib/pake'
import { selectApps } from '../lib/registry'
import { parseIds } from '../lib/version'

const args = {
  apps: {
    description: 'Comma-separated IDs (empty = all)',
    required: false,
    type: 'positional',
  },
  debug: {
    default: false,
    description: 'Debug build with verbose output',
    type: 'boolean',
  },
} as const

export default defineCommand({
  args,
  meta: {
    description: 'Build if needed and install the .app into /Applications',
    name: 'install',
  },
  run({ args: parsed, data, rawArgs }) {
    assertKnownFlags(rawArgs, args)
    const io = resolveIO(data)
    for (const app of selectApps(parseIds(parsed.apps))) {
      installApp(app, { debug: parsed.debug, log: io.log })
    }
  },
})
