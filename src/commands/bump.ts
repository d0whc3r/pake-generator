import { defineCommand } from 'citty'
import { assertKnownFlags, resolveIO } from '../lib/cli-io'
import { bumpAppVersion } from '../lib/registry'

const args = {
  id: {
    description: 'App ID',
    required: true,
    type: 'positional',
  },
  release: {
    default: 'patch',
    description: 'patch | minor | major | explicit x.y.z version',
    required: false,
    type: 'positional',
  },
} as const

export default defineCommand({
  args,
  meta: {
    description: 'Bump the appVersion field of apps/<id>.json',
    name: 'bump',
  },
  run({ args: parsed, data, rawArgs }) {
    assertKnownFlags(rawArgs, args)
    const io = resolveIO(data)
    bumpAppVersion(parsed.id, parsed.release, io.log)
  },
})
