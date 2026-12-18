import { type ArgsDef, type CommandDef, runCommand as runCittyCommand } from 'citty'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Add from '../src/commands/add'
import Build from '../src/commands/build'
import Bump from '../src/commands/bump'
import Install from '../src/commands/install'
import List from '../src/commands/list'
import Remove from '../src/commands/remove'
import Uninstall from '../src/commands/uninstall'
import Update from '../src/commands/update'
import UpdateAll from '../src/commands/update-all'
import { buildApp, installApp, uninstallApp } from '../src/lib/pake'

const holder = vi.hoisted(() => ({ apps: '', dist: '', state: '' }))

vi.mock('../src/lib/paths', async (importActual) => {
  const actual = await importActual<typeof import('../src/lib/paths')>()
  return {
    ...actual,
    get APPS_DIR() {
      return holder.apps
    },
    get DIST_DIR() {
      return holder.dist
    },
    get STATE_FILE() {
      return holder.state
    },
  }
})

vi.mock('../src/lib/registry', async (importActual) => {
  const actual = await importActual<typeof import('../src/lib/registry')>()
  return {
    ...actual,
    appFile: (id: string) => actual.appFile(id, holder.apps),
    bumpAppVersion: (id: string, release: string, log: (msg: string) => void) =>
      actual.bumpAppVersion(id, release, log, holder.apps),
    listAppIds: () => actual.listAppIds(holder.apps),
    readApp: (id: string) => actual.readApp(id, holder.apps),
    selectApps: (ids: string[]) => actual.selectApps(ids, holder.apps),
    writeApp: (app: Parameters<typeof actual.writeApp>[0]) => actual.writeApp(app, holder.apps),
  }
})

vi.mock('../src/lib/state', async (importActual) => {
  const actual = await importActual<typeof import('../src/lib/state')>()
  return {
    ...actual,
    readState: () => actual.readState(holder.state),
    writeState: (state: Parameters<typeof actual.writeState>[0]) =>
      actual.writeState(state, holder.state),
  }
})

vi.mock('../src/lib/pake', () => ({
  buildApp: vi.fn(),
  installApp: vi.fn(),
  pakeCliVersion: vi.fn(() => '0.0.0'),
  uninstallApp: vi.fn(),
}))

const buildMock = vi.mocked(buildApp)
const installMock = vi.mocked(installApp)
const uninstallMock = vi.mocked(uninstallApp)

let tmp: string

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pake-cmd-'))
  holder.apps = path.join(tmp, 'apps')
  holder.dist = path.join(tmp, 'dist')
  holder.state = path.join(holder.dist, 'state.json')
  fs.mkdirSync(holder.apps, { recursive: true })
  fs.mkdirSync(holder.dist, { recursive: true })
  vi.clearAllMocks()
})

afterEach(() => {
  fs.rmSync(tmp, { force: true, recursive: true })
})

interface Captured {
  logs: string[]
  warns: string[]
}

async function runCommand<T extends ArgsDef>(
  cmd: CommandDef<T>,
  argv: string[],
): Promise<Captured> {
  const captured: Captured = { logs: [], warns: [] }
  await runCittyCommand(cmd, {
    data: {
      log: (msg: string) => captured.logs.push(msg),
      warn: (msg: string) => captured.warns.push(msg),
    },
    rawArgs: argv,
  })
  return captured
}

function seedApp(id: string, extra: Record<string, unknown> = {}): void {
  fs.writeFileSync(
    path.join(holder.apps, `${id}.json`),
    `${JSON.stringify({ name: id, url: `https://${id}.com`, ...extra }, null, 2)}\n`,
  )
}

function readSeededApp(id: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(holder.apps, `${id}.json`), 'utf8'))
}

describe('add', () => {
  it('creates apps/<id>.json with the default schema, identifier and version', async () => {
    const { logs } = await runCommand(Add, ['https://demo.com', '--name', 'My Demo'])

    expect(readSeededApp('my-demo')).toEqual({
      $schema: expect.stringContaining('pake.schema.json'),
      appVersion: '1.0.0',
      identifier: 'com.pake.mydemo',
      name: 'My Demo',
      url: 'https://demo.com',
    })
    expect(logs[0]).toContain('registered as apps/my-demo.json (v1.0.0)')
    expect(logs[1]).toContain('pnpm pake install my-demo')
  })

  it('honors --id, --identifier, --version and the typed --set values', async () => {
    await runCommand(Add, [
      'https://x.com',
      '--name',
      'X',
      '--id',
      'custom',
      '--identifier',
      'com.example.x',
      '--version',
      '2.1.0',
      '--set',
      'width=1200',
      '--set',
      'hideTitleBar=true',
      '--set',
      'theme=dark',
    ])

    expect(readSeededApp('custom')).toMatchObject({
      appVersion: '2.1.0',
      hideTitleBar: true,
      identifier: 'com.example.x',
      theme: 'dark',
      width: 1200,
    })
  })

  it('fails when the URL is not http(s)', async () => {
    await expect(runCommand(Add, ['not-a-url', '--name', 'Demo'])).rejects.toThrow('invalid URL')
  })

  it('fails when the name cannot produce a non-empty slug and no --id is given', async () => {
    await expect(runCommand(Add, ['https://demo.com', '--name', '!!!'])).rejects.toThrow(
      'could not derive an id',
    )
  })

  it('fails when the version is not x.y.z', async () => {
    await expect(
      runCommand(Add, ['https://demo.com', '--name', 'Demo', '--version', '1.0']),
    ).rejects.toThrow('invalid version')
  })

  it('fails when --set is not in key=value format', async () => {
    await expect(
      runCommand(Add, ['https://demo.com', '--name', 'Demo', '--set', 'key-only']),
    ).rejects.toThrow('is not in key=value format')
  })

  it('fails when the id is already registered', async () => {
    seedApp('demo')
    await expect(
      runCommand(Add, ['https://demo.com', '--name', 'Demo', '--id', 'demo']),
    ).rejects.toThrow('app "demo" already exists')
  })
})

describe('list', () => {
  it('warns when there are no registered apps', async () => {
    const { logs } = await runCommand(List, [])
    expect(logs[0]).toContain('No apps registered')
  })

  it('shows the id, the config version and the last build version', async () => {
    seedApp('slack', { appVersion: '1.2.3', name: 'Slack' })
    seedApp('figma', { name: 'Figma' })
    fs.writeFileSync(
      holder.state,
      JSON.stringify({ slack: { builtAt: 'x', bundle: 'Slack.app', version: '1.2.3' } }),
    )

    const { logs } = await runCommand(List, [])
    expect(logs[0]).toContain('ID')
    expect(logs[1]).toContain('figma')
    expect(logs[1]).toContain('1.0.0')
    expect(logs[1]).toContain('-')
    expect(logs[2]).toContain('slack')
    expect(logs[2]).toContain('1.2.3')
    expect(logs[2]).toContain('Slack (https://slack.com)')
  })
})

describe('bump', () => {
  it('bumps the appVersion in the JSON and announces it', async () => {
    seedApp('demo', { appVersion: '1.0.0' })
    const { logs } = await runCommand(Bump, ['demo', 'minor'])
    expect(readSeededApp('demo').appVersion).toBe('1.1.0')
    expect(logs).toEqual(['OK demo: v1.0.0 -> v1.1.0'])
  })

  it('defaults to patch', async () => {
    seedApp('demo', { appVersion: '1.0.0' })
    await runCommand(Bump, ['demo'])
    expect(readSeededApp('demo').appVersion).toBe('1.0.1')
  })

  it('fails when the app does not exist', async () => {
    await expect(runCommand(Bump, ['ghost'])).rejects.toThrow('does not exist in apps/')
  })
})

describe('build', () => {
  it('builds only the given ids', async () => {
    seedApp('slack')
    seedApp('figma')
    await runCommand(Build, ['slack'])
    expect(buildMock).toHaveBeenCalledTimes(1)
    expect(buildMock.mock.calls[0][0].id).toBe('slack')
  })

  it('builds every registered app when no ids are given', async () => {
    seedApp('slack')
    seedApp('figma')
    await runCommand(Build, [])
    expect(buildMock.mock.calls.map(([app]) => app.id)).toEqual(['figma', 'slack'])
  })

  it('forwards --debug to buildApp', async () => {
    seedApp('slack')
    await runCommand(Build, ['slack', '--debug'])
    expect(buildMock.mock.calls[0][1]).toMatchObject({ debug: true })
  })

  it('fails when there are no registered apps', async () => {
    await expect(runCommand(Build, [])).rejects.toThrow('no apps in apps/')
  })
})

describe('install', () => {
  it('installs only the given ids', async () => {
    seedApp('slack')
    seedApp('figma')
    await runCommand(Install, ['slack,figma'])
    expect(installMock.mock.calls.map(([app]) => app.id)).toEqual(['slack', 'figma'])
  })

  it('installs every app when no ids are given and forwards --debug', async () => {
    seedApp('slack')
    await runCommand(Install, ['--debug'])
    expect(installMock).toHaveBeenCalledTimes(1)
    expect(installMock.mock.calls[0][1]).toMatchObject({ debug: true })
  })
})

describe('uninstall', () => {
  it('requires at least one id', async () => {
    await expect(runCommand(Uninstall, [''])).rejects.toThrow('give at least one id')
    expect(uninstallMock).not.toHaveBeenCalled()
  })

  it('uninstalls the given ids', async () => {
    seedApp('slack')
    seedApp('figma')
    await runCommand(Uninstall, ['slack,figma'])
    expect(uninstallMock.mock.calls.map(([app]) => app.id)).toEqual(['slack', 'figma'])
  })
})

describe('update', () => {
  it('requires at least one id', async () => {
    await expect(runCommand(Update, [''])).rejects.toThrow('give at least one id')
  })

  it('bumps and then installs the already-updated version', async () => {
    seedApp('demo', { appVersion: '1.2.3' })
    const { logs } = await runCommand(Update, ['demo', '--release', 'major'])

    expect(readSeededApp('demo').appVersion).toBe('2.0.0')
    expect(installMock).toHaveBeenCalledTimes(1)
    expect(installMock.mock.calls[0][0]).toMatchObject({ appVersion: '2.0.0', id: 'demo' })
    expect(logs[0]).toContain('OK demo: v1.2.3 -> v2.0.0')
  })
})

describe('update-all', () => {
  it('bumps and installs every registered app', async () => {
    seedApp('slack', { appVersion: '1.0.0' })
    seedApp('figma', { appVersion: '2.0.0' })
    await runCommand(UpdateAll, ['--release', 'minor'])

    expect(readSeededApp('figma').appVersion).toBe('2.1.0')
    expect(readSeededApp('slack').appVersion).toBe('1.1.0')
    expect(installMock.mock.calls.map(([app]) => app.id)).toEqual(['figma', 'slack'])
  })

  it('prints a helpful message when no apps are registered', async () => {
    const { logs } = await runCommand(UpdateAll, [])
    expect(logs[0]).toContain('No apps registered')
    expect(installMock).not.toHaveBeenCalled()
  })
})

describe('remove', () => {
  it('deletes the JSON, the dist dir and the state entry without touching /Applications', async () => {
    seedApp('demo')
    fs.mkdirSync(path.join(holder.dist, 'demo'), { recursive: true })
    fs.writeFileSync(
      holder.state,
      JSON.stringify({ demo: { builtAt: 'x', bundle: 'Demo.app', version: '1.0.0' } }),
    )

    const { logs } = await runCommand(Remove, ['demo'])

    expect(fs.existsSync(path.join(holder.apps, 'demo.json'))).toBe(false)
    expect(fs.existsSync(path.join(holder.dist, 'demo'))).toBe(false)
    expect(JSON.parse(fs.readFileSync(holder.state, 'utf8'))).toEqual({})
    expect(uninstallMock).not.toHaveBeenCalled()
    expect(logs.at(-1)).toContain('removed from the registry')
  })

  it('with --uninstall it uninstalls the .app before deleting', async () => {
    seedApp('demo')
    await runCommand(Remove, ['demo', '--uninstall'])
    expect(uninstallMock).toHaveBeenCalledTimes(1)
    expect(uninstallMock.mock.calls[0][0].id).toBe('demo')
  })

  it('fails when the app does not exist', async () => {
    await expect(runCommand(Remove, ['ghost'])).rejects.toThrow('does not exist in apps/')
  })
})
