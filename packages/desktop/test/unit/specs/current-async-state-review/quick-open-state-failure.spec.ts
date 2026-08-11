import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/node/fileSearcher', () => ({
  default: class FileSearcher {
    search = vi.fn()
  }
}))
vi.mock('@/commands/descriptions', () => ({ default: () => 'Quick Open' }))
vi.mock('@/i18n', () => ({ t: (key: string) => key }))

import QuickOpenCommand from '@/commands/quickOpen'

describe('CURRENT ASYNC STATE REVIEW - quick-open state (delete this directory when fixed)', () => {
  beforeEach(() => {
    Object.assign(window, {
      fileUtils: {
        isChildOfDirectory: vi.fn(() => false),
        MARKDOWN_INCLUSIONS: ['.md'],
        hasMarkdownExtension: vi.fn(() => true)
      },
      path: { relative: vi.fn((_from: string, to: string) => to) }
    })
  })

  it('opens the palette for open files when no project folder is active', async() => {
    const command = new QuickOpenCommand({
      editor: { tabs: [{ pathname: '/notes/standalone.md' }] },
      project: { projectTree: null }
    } as never)

    await expect(command.run()).resolves.toBeUndefined()
    expect(command.subcommands).toEqual([
      expect.objectContaining({ id: '/notes/standalone.md' })
    ])
  })
})
