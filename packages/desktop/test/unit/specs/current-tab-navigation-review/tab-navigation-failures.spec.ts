import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  const globalWithWindow = globalThis as unknown as { window?: Record<string, unknown> }
  globalWithWindow.window ??= {}
  Object.assign(globalWithWindow.window, {
    path: {
      sep: '/',
      dirname: (pathname: string) => pathname.replace(/[\\/][^\\/]*$/, ''),
      basename: (pathname: string) => pathname.split(/[\\/]/).pop() ?? '',
      join: (...parts: string[]) => parts.join('/'),
      normalize: (pathname: string) => pathname,
      relative: (_from: string, to: string) => to,
      resolve: (...parts: string[]) => parts.join('/'),
      isAbsolute: (pathname: string) => /^[a-z]:[\\/]/i.test(pathname) || pathname.startsWith('/'),
      extname: () => '.md'
    },
    fileUtils: {
      isSamePathSync: (first: string, second: string) => {
        const normalize = (pathname: string) => pathname.replace(/\\/g, '/').toLowerCase()
        return normalize(first) === normalize(second)
      },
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

import bus from '@/bus'
import { useEditorStore } from '@/store/editor'
import type { IFileState } from '@shared/types/files'

const makeTab = (id: string, pathname: string): IFileState => ({
  id,
  filename: pathname.split(/[\\/]/).pop() ?? `${id}.md`,
  pathname,
  markdown: id,
  isSaved: true,
  encoding: { encoding: 'utf8', isBom: false },
  lineEnding: 'lf',
  adjustLineEndingOnSave: false,
  trimTrailingNewline: 0,
  history: { stack: [], index: -1, lastEditIndex: -1, lastInitIndex: -1 },
  lastSavedHistoryId: -1,
  cursor: null,
  wordCount: { paragraph: 1, word: 1, character: 1, all: 1 },
  searchMatches: { index: -1, matches: [], value: '' },
  scrollTop: 0,
  muyaIndexCursor: null,
  notifications: []
}) as IFileState

describe('CURRENT TAB NAVIGATION REVIEW — switching and close selection (delete this directory when fixed)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    bus.all.clear()
  })

  it('switches by filepath using platform-aware path identity', () => {
    const first = makeTab('first', 'C:\\Notes\\First.md')
    const readme = makeTab('readme', 'C:\\Notes\\README.md')
    const store = useEditorStore()
    store.tabs = [first, readme]
    store.currentFile = first
    store.updateTabIdToIndex()

    store.SWITCH_TAB_BY_FILEPATH('c:/notes/readme.md')

    expect(store.currentFile?.id).toBe(readme.id)
  })

  it('switches directly by index when restored tabs exist without a current tab', () => {
    const first = makeTab('first', '/notes/first.md')
    const second = makeTab('second', '/notes/second.md')
    const store = useEditorStore()
    store.tabs = [first, second]
    store.currentFile = null
    store.updateTabIdToIndex()

    store.SWITCH_TAB_BY_INDEX(1)

    expect(store.currentFile).toMatchObject({ id: second.id })
  })

  it('selects the adjacent surviving tab after a multi-tab close removes the active tab', () => {
    const first = makeTab('first', '/notes/first.md')
    const before = makeTab('before', '/notes/before.md')
    const active = makeTab('active', '/notes/active.md')
    const after = makeTab('after', '/notes/after.md')
    const store = useEditorStore()
    store.tabs = [first, before, active, after]
    store.currentFile = active
    store.updateTabIdToIndex()

    store.CLOSE_TABS([before.id, active.id])

    expect(store.tabs).toEqual([first, after])
    expect(store.currentFile?.id).toBe(after.id)
  })
})
