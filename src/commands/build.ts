import { defineCommand } from 'citty'
import { assertKnownFlags, resolveIO } from '../lib/cli-io'
import { buildApp } from '../lib/pake'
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
    description: 'Build apps into dist/<id>/ (all of them if no ids are given)',
    name: 'build',
  },
  run({ args: parsed, data, rawArgs }) {
    assertKnownFlags(rawArgs, args)
    const io = resolveIO(data)
    for (const app of selectApps(parseIds(parsed.apps))) {
      buildApp(app, { debug: parsed.debug, log: io.log })
    }
  },
})
