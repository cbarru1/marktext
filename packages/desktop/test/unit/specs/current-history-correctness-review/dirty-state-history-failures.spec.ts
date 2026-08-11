import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SyntheticHistory } from '@/components/editorWithTabs/syntheticHistory'

vi.hoisted(() => {
  const globalWithWindow = globalThis as unknown as { window?: Record<string, unknown> }
  globalWithWindow.window ??= {}
  Object.assign(globalWithWindow.window, {
    path: {
      sep: '/',
      dirname: (pathname: string) => pathname.replace(/\/[^/]*$/, ''),
      basename: (pathname: string) => pathname.split('/').pop() ?? '',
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

const makeSavedTab = (markdown: string, trimTrailingNewline = 3) => ({
  id: 'history-tab',
  filename: 'history.md',
  pathname: '/notes/history.md',
  markdown,
  trimTrailingNewline,
  isSaved: true,
  lastSavedHistoryId: 0,
  history: {
    stack: [{ id: 0 }],
    index: 0,
    lastEditIndex: 0,
    lastInitIndex: -1
  }
})

describe('CURRENT HISTORY CORRECTNESS REVIEW — dirty-state restoration (delete this directory when fixed)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('marks a preserved trailing-newline edit dirty when newline trimming is disabled', () => {
    const store = useEditorStore()
    const tab = makeSavedTab('hello\n', 3)
    const history = new SyntheticHistory(tab.markdown)
    store.tabs = [tab] as unknown as typeof store.tabs
    store.tabIdToIndex = { [tab.id]: 0 }

    store.LISTEN_FOR_CONTENT_CHANGE({
      id: tab.id,
      markdown: 'hello\n\n',
      history: history.build('hello\n\n') as never
    })

    expect(tab.markdown).toBe('hello\n\n')
    expect(tab.isSaved).toBe(false)
  })

  it('returns a source-mode tab to clean when undo restores the saved content', () => {
    const store = useEditorStore()
    const tab = makeSavedTab('saved text')
    store.tabs = [tab] as unknown as typeof store.tabs
    store.tabIdToIndex = { [tab.id]: 0 }

    store.LISTEN_FOR_CONTENT_CHANGE({ id: tab.id, markdown: 'draft text' })
    expect(tab.isSaved).toBe(false)

    store.LISTEN_FOR_CONTENT_CHANGE({ id: tab.id, markdown: 'saved text' })

    expect(tab.isSaved).toBe(true)
  })

  it('returns a source-mode tab to clean when redo restores newly saved content', () => {
    const store = useEditorStore()
    const tab = makeSavedTab('original')
    store.tabs = [tab] as unknown as typeof store.tabs
    store.tabIdToIndex = { [tab.id]: 0 }

    store.LISTEN_FOR_CONTENT_CHANGE({ id: tab.id, markdown: 'saved revision' })
    tab.isSaved = true // Simulate the successful save acknowledgement.

    store.LISTEN_FOR_CONTENT_CHANGE({ id: tab.id, markdown: 'original' })
    expect(tab.isSaved).toBe(false)

    store.LISTEN_FOR_CONTENT_CHANGE({ id: tab.id, markdown: 'saved revision' })

    expect(tab.isSaved).toBe(true)
  })
})
