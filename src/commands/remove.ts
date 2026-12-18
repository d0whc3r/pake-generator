import { defineCommand } from 'citty'
import fs from 'node:fs'
import path from 'node:path'
import { assertKnownFlags, resolveIO } from '../lib/cli-io'
import { uninstallApp } from '../lib/pake'
import { DIST_DIR } from '../lib/paths'
import { appFile, readApp } from '../lib/registry'
import { readState, writeState } from '../lib/state'

const args = {
  id: {
    description: 'App ID',
    required: true,
    type: 'positional',
  },
  uninstall: {
    default: false,
    description: 'Also remove the .app from /Applications',
    type: 'boolean',
  },
} as const

export default defineCommand({
  args,
  meta: {
    description: 'Remove an app from the registry (and from /Applications with --uninstall)',
    name: 'remove',
  },
  run({ args: parsed, data, rawArgs }) {
    assertKnownFlags(rawArgs, args)
    const io = resolveIO(data)
    const app = readApp(parsed.id)
    if (parsed.uninstall) {
      uninstallApp(app, io.log)
    }
    fs.rmSync(appFile(app.id))
    fs.rmSync(path.join(DIST_DIR, app.id), { force: true, recursive: true })
    const state = readState()
    delete state[app.id]
    writeState(state)
    io.log(`OK app "${app.id}" removed from the registry`)
  },
})
