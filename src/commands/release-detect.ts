import { defineCommand } from 'citty'
import fs from 'node:fs'
import { assertKnownFlags, resolveIO } from '../lib/cli-io'
import { detectReleases } from '../lib/release'

const args = {
  dry: {
    default: false,
    description: 'Only report; do not push seed tags nor the version bump commit',
    type: 'boolean',
  },
} as const

export default defineCommand({
  args,
  meta: {
    description:
      'Detect which apps need a new release (per-app semantic-release, filtered by changed paths)',
    name: 'release-detect',
  },
  async run({ args: parsed, data, rawArgs }) {
    assertKnownFlags(rawArgs, args)
    const io = resolveIO(data)
    const { releases, sha } = await detectReleases({ dry: parsed.dry, log: io.log })
    // The matrix only needs the ids; notes stay out of the workflow output.
    const include = releases.map(({ id, type, version }) => ({ id, type, version }))
    const matrix = JSON.stringify({ include })
    io.log(releases.length === 0 ? 'no app needs a release' : `matrix: ${matrix}`)
    writeGithubOutput('has', String(releases.length > 0))
    writeGithubOutput('matrix', matrix)
    writeGithubOutput('sha', sha)
  },
})

function writeGithubOutput(name: string, value: string): void {
  const file = process.env.GITHUB_OUTPUT
  if (file !== undefined && file !== '') {
    fs.appendFileSync(file, `${name}=${value}\n`)
  }
}
