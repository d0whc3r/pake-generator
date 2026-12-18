import { defineCommand } from 'citty'
import { assertKnownFlags, resolveIO } from '../lib/cli-io'
import { releaseApp } from '../lib/release'

const args = {
  debug: {
    default: false,
    description: 'Debug build with verbose output',
    type: 'boolean',
  },
  id: {
    description: 'App ID',
    required: true,
    type: 'positional',
  },
} as const

export default defineCommand({
  args,
  meta: {
    description: 'Build one app with pake and publish its GitHub release (semantic-release)',
    name: 'release-app',
  },
  async run({ args: parsed, data, rawArgs }) {
    assertKnownFlags(rawArgs, args)
    const io = resolveIO(data)
    const result = await releaseApp(parsed.id, { debug: parsed.debug, log: io.log })
    if (result) {
      io.log(`OK ${parsed.id} v${result.nextRelease.version} released`)
    } else {
      io.log(`-- ${parsed.id}: nothing to release`)
    }
  },
})
