import { defineCommand } from 'citty'
import { assertKnownFlags, resolveIO } from '../lib/cli-io'
import { appVersion, listAppIds, readApp } from '../lib/registry'
import { readState } from '../lib/state'

const args = {} as const

export default defineCommand({
  args,
  meta: {
    description: 'List the registered apps, their version and last build',
    name: 'list',
  },
  run({ data, rawArgs }) {
    assertKnownFlags(rawArgs, args)
    const io = resolveIO(data)
    const ids = listAppIds()
    if (ids.length === 0) {
      io.log('No apps registered. Add one with:')
      io.log('  pnpm pake add https://example.com --name "Example"')
      return
    }
    const state = readState()
    io.log(`${'ID'.padEnd(18)} ${'VERSION'.padEnd(9)} ${'BUILD'.padEnd(9)} NAME`)
    for (const id of ids) {
      const app = readApp(id)
      const built = state[id]?.version ?? '-'
      io.log(
        `${id.padEnd(18)} ${appVersion(app).padEnd(9)} ${built.padEnd(9)} ${app.name} (${app.url})`,
      )
    }
  },
})
