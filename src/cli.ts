#!/usr/bin/env node
import { defineCommand, runCommand, showUsage } from 'citty'
import add from './commands/add'
import build from './commands/build'
import bump from './commands/bump'
import install from './commands/install'
import list from './commands/list'
import remake from './commands/remake'
import remove from './commands/remove'
import uninstall from './commands/uninstall'
import update from './commands/update'
import updateAll from './commands/update-all'
import { CliError } from './lib/cli-io'

const subCommands = {
  add,
  build,
  bump,
  install,
  list,
  readme: () => import('./commands/readme').then((mod) => mod.default),
  'release-app': () => import('./commands/release-app').then((mod) => mod.default),
  'release-detect': () => import('./commands/release-detect').then((mod) => mod.default),
  remake,
  remove,
  uninstall,
  update,
  'update-all': updateAll,
}

export const main = defineCommand({
  meta: {
    description: 'Registry and tooling to generate, install and maintain macOS desktop apps',
    name: 'pake',
    version: '1.0.0',
  },
  subCommands,
})

const rawArgs = process.argv.slice(2)
const first = rawArgs.at(0)

try {
  if (first === undefined || first === '--help' || first === '-h') {
    await showUsage(main)
  } else if (first === 'help') {
    const target = rawArgs.at(1)
    await (target !== undefined && target in subCommands
      ? runCommand(main, { rawArgs: [target, '--help'] })
      : showUsage(main))
  } else if (first === '--version' || first === '-v') {
    console.log('1.0.0')
  } else if (first.startsWith('-')) {
    throw new CliError(`unknown flag: ${first}`, 2)
  } else if (!(first in subCommands)) {
    throw new CliError(`command ${first} not found`, 2)
  } else {
    await runCommand(main, { rawArgs })
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  console.error(`Error: ${message}`)
  process.exitCode = error instanceof CliError ? error.exitCode : 1
}
