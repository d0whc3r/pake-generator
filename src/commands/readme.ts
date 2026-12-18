import { defineCommand } from 'citty'
import { assertKnownFlags, resolveIO } from '../lib/cli-io'
import { updateReadme } from '../lib/readme'
import { latestReleases, tagFor } from '../lib/release'

const args = {} as const

export default defineCommand({
  args,
  meta: {
    description: 'Refresh the release links in the README from the published tags',
    name: 'readme',
  },
  run({ data, rawArgs }) {
    assertKnownFlags(rawArgs, args)
    const io = resolveIO(data)
    const links = latestReleases()
    const summary = links.map((link) => tagFor(link.id, link.version)).join(', ')
    if (updateReadme(links)) {
      io.log(`OK README release links updated (${summary})`)
    } else {
      io.log('-- README release links already up to date')
    }
  },
})
