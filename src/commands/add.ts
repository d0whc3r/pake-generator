import { defineCommand } from 'citty'
import fs from 'node:fs'
import { assertKnownFlags, CliError, resolveIO } from '../lib/cli-io'
import { PAKE_SCHEMA } from '../lib/paths'
import { appFile, type PakeConfig, writeApp } from '../lib/registry'
import { isValidHttpUrl, isValidVersion, slugify } from '../lib/version'

const args = {
  id: {
    description: 'Internal identifier (defaults to the slug of the name)',
    type: 'string',
  },
  identifier: {
    description: 'Bundle ID (defaults to com.pake.<slug>)',
    type: 'string',
  },
  name: {
    description: 'App name (becomes the .app name)',
    required: true,
    type: 'string',
  },
  set: {
    description: 'Pake option as key=value (repeatable, e.g. --set width=1200)',
    type: 'string',
  },
  url: {
    description: 'URL of the website to package',
    required: true,
    type: 'positional',
  },
  version: {
    default: '1.0.0',
    description: 'Initial version (appVersion)',
    type: 'string',
  },
} as const

export default defineCommand({
  args,
  meta: {
    description: 'Register a new app by creating apps/<id>.json with the Pake config',
    name: 'add',
  },
  run({ args: parsed, data, rawArgs }) {
    assertKnownFlags(rawArgs, args)
    const io = resolveIO(data)

    if (!isValidHttpUrl(parsed.url)) {
      throw new CliError(`invalid URL: "${parsed.url}" (expected http:// or https://)`)
    }
    if (!isValidVersion(parsed.version)) {
      throw new CliError(`invalid version: "${parsed.version}" (use the x.y.z format)`)
    }

    const nameSlug = slugify(parsed.name)
    const id = parsed.id ?? nameSlug
    if (!id) {
      throw new CliError(`could not derive an id from name "${parsed.name}"; pass an explicit --id`)
    }

    const config: PakeConfig = {
      $schema: PAKE_SCHEMA,
      appVersion: parsed.version,
      identifier: parsed.identifier ?? `com.pake.${id.replaceAll('-', '')}`,
      name: parsed.name,
      url: parsed.url,
    }

    for (const entry of collectSetValues(rawArgs)) {
      const eq = entry.indexOf('=')
      if (eq === -1) {
        throw new CliError(`--set ${entry} is not in key=value format`)
      }
      config[entry.slice(0, eq)] = parseValue(entry.slice(eq + 1))
    }

    if (fs.existsSync(appFile(id))) {
      throw new CliError(`app "${id}" already exists (${appFile(id)})`)
    }

    writeApp({ id, ...config })
    io.log(`OK app "${config.name}" registered as apps/${id}.json (v${parsed.version})`)
    io.log(`   Next step: pnpm pake install ${id}`)
  },
})

function collectSetValues(rawArgs: string[]): string[] {
  const values: string[] = []
  for (let i = 0; i < rawArgs.length; i += 1) {
    const token = rawArgs[i]
    if (token === '--') {
      break
    }
    if (token === '--set') {
      const next = rawArgs.at(i + 1)
      if (next !== undefined) {
        values.push(next)
        i += 1
      }
    } else if (token.startsWith('--set=')) {
      values.push(token.slice('--set='.length))
    }
  }
  return values
}

export function parseValue(value: string): unknown {
  if (value === 'true') {
    return true
  }
  if (value === 'false') {
    return false
  }
  if (/^-?\d+(\.\d+)?$/.test(value)) {
    return Number(value)
  }
  return value
}
