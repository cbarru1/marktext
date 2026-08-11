import { describe, expect, it } from 'vitest'

import commands from '@/commands'
import {
  ribbonCommandIds,
  ribbonTabs
} from '@/components/ribbonBar/model'

describe('RIBBON AND NAVIGATION REVIEW', () => {
  it('provides the expected Word-style ribbon tabs', () => {
    expect(ribbonTabs.map(({ id }) => id)).toEqual(['file', 'home', 'insert', 'view'])
  })

  it('routes every ribbon command through an existing MarkText command', () => {
    const commandIds = new Set(commands.map(({ id }) => id))

    expect(ribbonCommandIds.length).toBeGreaterThan(20)
    expect(ribbonCommandIds.filter((id) => !commandIds.has(id))).toEqual([])
  })
})
