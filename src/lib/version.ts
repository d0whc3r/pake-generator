export type Release = 'major' | 'minor' | 'patch'

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function isValidVersion(version: string): boolean {
  return /^\d+\.\d+\.\d+$/.test(version)
}

export function isValidHttpUrl(input: string): boolean {
  try {
    const parsed = new URL(input)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function parseIds(arg: string | undefined): string[] {
  return (arg ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
}

export function bumpVersion(version: string, release: string): string {
  if (isValidVersion(release)) {
    return release
  }
  const [major, minor, patch] = version.split('.').map(Number)
  switch (release) {
    case 'major':
      return `${major + 1}.0.0`
    case 'minor':
      return `${major}.${minor + 1}.0`
    case 'patch':
      return `${major}.${minor}.${patch + 1}`
    default:
      throw new Error(`invalid release: "${release}" (use patch, minor, major or an x.y.z version)`)
  }
}
