import { defineCommand } from 'citty'
import { assertKnownFlags, resolveIO } from '../lib/cli-io'
import { listAppIds } from '../lib/registry'
import { updateAppIds } from './update'

const args = {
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

export default defineCommand({
  args,
  meta: {
    description: 'bump + build + install every registered app in a single step',
    name: 'update-all',
  },
  run({ args: parsed, data, rawArgs }) {
    assertKnownFlags(rawArgs, args)
    const io = resolveIO(data)
    const ids = listAppIds()
    if (ids.length === 0) {
      io.log('No apps registered. Add one with:')
      io.log('  pnpm pake add https://example.com --name "Example"')
      return
    }
    updateAppIds(ids, { debug: parsed.debug, log: io.log, release: parsed.release })
  },
})
