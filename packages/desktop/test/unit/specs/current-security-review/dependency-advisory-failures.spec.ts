import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

type Version = readonly [major: number, minor: number, patch: number]

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../../..')
const lockfile = readFileSync(resolve(repositoryRoot, 'pnpm-lock.yaml'), 'utf8')

const lockedVersions = (packageName: string): Version[] => {
  const escapedName = packageName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`^  ${escapedName}@(\\d+)\\.(\\d+)\\.(\\d+):`, 'gm')
  return [...lockfile.matchAll(pattern)].map(match => [
    Number(match[1]),
    Number(match[2]),
    Number(match[3])
  ])
}

const compareVersion = (left: Version, right: Version): number => {
  for (let i = 0; i < left.length; i++) {
    const difference = left[i] - right[i]
    if (difference) return difference
  }
  return 0
}

describe('CURRENT SECURITY REVIEW — dependency advisory failures (delete this directory when fixed)', () => {
  it('does not lock a tar release affected by GHSA-23hp-3jrh-7fpw', () => {
    const vulnerable = lockedVersions('tar').filter(version =>
      compareVersion(version, [7, 5, 19]) < 0
    )

    expect(vulnerable).toEqual([])
  })

  it('does not lock tmp 0.2.6 affected by GHSA-7c78-jf6q-g5cm', () => {
    expect(lockedVersions('tmp')).not.toContainEqual([0, 2, 6])
  })

  it('does not lock vulnerable brace-expansion releases', () => {
    const patchedByMajor = new Map<number, Version>([
      [1, [1, 1, 18]],
      [2, [2, 1, 4]],
      [5, [5, 0, 9]]
    ])
    const vulnerable = lockedVersions('brace-expansion').filter(version => {
      const patched = patchedByMajor.get(version[0])
      return patched ? compareVersion(version, patched) < 0 : false
    })

    expect(vulnerable).toEqual([])
  })

  it('does not lock fast-uri affected by GHSA-4c8g-83qw-93j6', () => {
    const vulnerable = lockedVersions('fast-uri').filter(version =>
      version[0] === 3 && compareVersion(version, [3, 1, 3]) < 0
    )

    expect(vulnerable).toEqual([])
  })
})
