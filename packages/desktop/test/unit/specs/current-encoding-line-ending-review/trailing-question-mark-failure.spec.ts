import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  const globalWithWindow = globalThis as unknown as { window?: Record<string, unknown> }
  globalWithWindow.window ??= {}
  Object.assign(globalWithWindow.window, {
    path: {
      sep: '/',
      dirname: (pathname: string) => pathname.slice(0, pathname.lastIndexOf('/')) || '/',
      basename: (pathname: string) => pathname.slice(pathname.lastIndexOf('/') + 1),
      join: (...parts: string[]) => parts.join('/'),
      normalize: (pathname: string) => pathname,
      relative: (_from: string, to: string) => to,
      resolve: (...parts: string[]) => parts.join('/'),
      isAbsolute: (pathname: string) => pathname.startsWith('/'),
      extname: () => '.md'
    },
    fileUtils: {
      isSamePathSync: (first: string, second: string) => first === second,
      isChildOfDirectory: () => false
    },
    electron: {
      clipboard: { writeText: vi.fn() },
      ipcRenderer: { send: vi.fn(), invoke: vi.fn(), on: vi.fn() }
    },
    marktext: { env: { windowId: 1 } },
    DIRNAME: ''
  })
})

vi.mock('@/services/notification', () => ({
  default: { notify: vi.fn(), name: 'notify' }
}))

import { useEditorStore } from '@/store/editor'
import type { IFileState } from '@shared/types/files'

describe('CURRENT ENCODING AND LINE-ENDING REVIEW — trailing-newline trimming (delete this directory when fixed)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('removes the final newline without deleting a question mark before it', () => {
    const tab = {
      id: 'question-tab',
      filename: 'question.md',
      pathname: '/notes/question.md',
      markdown: 'Old content',
      isSaved: false,
      encoding: { encoding: 'utf8', isBom: false },
      lineEnding: 'lf',
      adjustLineEndingOnSave: false,
      trimTrailingNewline: 0,
      history: { stack: [], index: -1, lastEditIndex: -1, lastInitIndex: -1 },
      lastSavedHistoryId: -1,
      cursor: null,
      wordCount: { paragraph: 1, word: 1, character: 4, all: 4 },
      searchMatches: { index: -1, matches: [], value: '' },
      scrollTop: 0,
      muyaIndexCursor: null,
      notifications: []
    } as IFileState
    const store = useEditorStore()
    store.tabs = [tab]
    store.tabIdToIndex = { [tab.id]: 0 }
    store.currentFile = tab

    store.LISTEN_FOR_CONTENT_CHANGE({ id: tab.id, markdown: 'Why?\n' })

    expect(tab.markdown).toBe('Why?')
  })
})
