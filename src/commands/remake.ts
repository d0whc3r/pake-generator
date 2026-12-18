import { defineCommand } from 'citty'
import { assertKnownFlags, CliError, resolveIO } from '../lib/cli-io'
import { run } from '../lib/exec'
import { buildApp, installApp, pakeCliVersion } from '../lib/pake'
import { ROOT } from '../lib/paths'
import { type AppEntry, bumpAppVersion, readApp, selectApps } from '../lib/registry'
import { parseIds } from '../lib/version'

const args = {
  apps: {
    description: 'Comma-separated IDs (empty = all)',
    required: false,
    type: 'positional',
  },
  bump: {
    default: true,
    description: "Bump the apps' appVersion before rebuilding",
    negativeDescription: "Do not bump the apps' appVersion",
    type: 'boolean',
  },
  debug: {
    default: false,
    description: 'Debug build with verbose output',
    type: 'boolean',
  },
  install: {
    default: false,
    description: 'Reinstall the .app bundles into /Applications after building',
    type: 'boolean',
  },
  release: {
    default: 'patch',
    description: 'appVersion bump type: patch | minor | major',
    type: 'string',
  },
  upgrade: {
    default: true,
    description: 'Update pake-cli to the latest version before rebuilding',
    negativeDescription: 'Do not update pake-cli, use the current version',
    type: 'boolean',
  },
} as const

export default defineCommand({
  args,
  meta: {
    description:
      'Update pake-cli to the latest version and rebuild the apps (with a version bump and, optionally, reinstall)',
    name: 'remake',
  },
  run({ args: parsed, data, rawArgs }) {
    assertKnownFlags(rawArgs, args)
    const io = resolveIO(data)

    if (parsed.upgrade) {
      const before = pakeCliVersion()
      io.log('>> updating pake-cli to the latest version...')
      if (!run('pnpm', ['add', '-D', 'pake-cli@latest'], { cwd: ROOT })) {
        throw new CliError('could not update pake-cli')
      }
      const after = pakeCliVersion()
      io.log(
        before === after
          ? `OK pake-cli was already at v${after}`
          : `OK pake-cli: v${before} -> v${after}`,
      )
    }

    const succeeded: string[] = []
    const failed: string[] = []
    for (const app of selectApps(parseIds(parsed.apps))) {
      try {
        const target: AppEntry = parsed.bump
          ? bumpAppVersion(app.id, parsed.release, io.log)
          : readApp(app.id)
        if (parsed.install) {
          installApp(target, { debug: parsed.debug, log: io.log })
        } else {
          buildApp(target, { debug: parsed.debug, log: io.log })
        }
        succeeded.push(app.id)
      } catch (error) {
        io.warn(`${app.id}: ${error instanceof Error ? error.message : String(error)}`)
        failed.push(app.id)
      }
    }

    io.log(
      `\nSummary: ${succeeded.length} OK${succeeded.length > 0 ? ` (${succeeded.join(', ')})` : ''}`,
    )
    if (failed.length > 0) {
      throw new CliError(`${failed.length} app(s) failed: ${failed.join(', ')}`, 1)
    }
  },
})
