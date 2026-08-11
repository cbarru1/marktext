import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const harness = vi.hoisted(() => {
  const handlers = new Map<string, (...args: unknown[]) => unknown>()
  const send = vi.fn()
  const on = vi.fn((channel: string, handler: (...args: unknown[]) => unknown) => {
    handlers.set(channel, handler)
  })
  const testGlobal = globalThis as unknown as { window?: Record<string, unknown> }
  testGlobal.window ??= {}
  Object.assign(testGlobal.window, {
    DIRNAME: '',
    electron: {
      clipboard: { writeText: vi.fn() },
      ipcRenderer: {
        invoke: vi.fn(() => Promise.resolve(true)),
        on,
        send
      }
    },
    fileUtils: {
      isChildOfDirectory: (dir: string, child: string) => child.startsWith(`${dir}/`),
      isSamePathSync: (first: string, second: string) => first === second
    },
    marktext: { env: { windowId: 1 } },
    path: {
      basename: (pathname: string) => pathname.slice(pathname.lastIndexOf('/') + 1),
      dirname: (pathname: string) => pathname.slice(0, pathname.lastIndexOf('/')) || '/',
      extname: (pathname: string) => pathname.slice(pathname.lastIndexOf('.')),
      isAbsolute: (pathname: string) => pathname.startsWith('/'),
      join: (...parts: string[]) => parts.join('/').replace(/\/+/g, '/'),
      normalize: (pathname: string) => pathname,
      relative: (from: string, to: string) => to.replace(`${from}/`, ''),
      resolve: (...parts: string[]) => parts.join('/').replace(/\/+/g, '/'),
      sep: '/'
    }
  })
  return { handlers, on, send }
})

vi.mock('@/services/notification', () => ({
  default: { name: 'notify', notify: vi.fn() }
}))

import { useEditorStore } from '@/store/editor'
import { usePreferencesStore } from '@/store/preferences'
import type { IFileState } from '@shared/types/files'

const makeTab = (): IFileState => ({
  adjustLineEndingOnSave: false,
  cursor: null,
  encoding: { encoding: 'utf8', isBom: false },
  filename: 'note.md',
  history: { stack: [{ id: 7 }], index: 0, lastEditIndex: 0, lastInitIndex: -1 },
  id: 'tab-1',
  isSaved: false,
  lastSavedHistoryId: 0,
  lineEnding: 'lf',
  markdown: 'first version',
  muyaIndexCursor: null,
  notifications: [],
  pathname: '/project/note.md',
  scrollTop: 0,
  searchMatches: { index: -1, matches: [], value: '' },
  trimTrailingNewline: 0,
  wordCount: { all: 13, character: 12, paragraph: 1, word: 2 }
}) as IFileState

const seedStore = (tab: IFileState) => {
  const store = useEditorStore()
  store.tabs = [tab]
  store.tabIdToIndex = { [tab.id]: 0 }
  store.currentFile = tab
  store.LISTEN_FOR_SET_PATHNAME()
  return store
}

describe('CURRENT ASYNC STATE REVIEW - save acknowledgement races (delete this directory when fixed)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    harness.handlers.clear()
    harness.on.mockClear()
    harness.send.mockClear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('does not mark edits typed after a save request as persisted', () => {
    const tab = makeTab()
    const store = seedStore(tab)
    store.FILE_SAVE()

    tab.markdown = 'first version plus a later edit'
    tab.history = {
      stack: [{ id: 7 }, { id: 8 }],
      index: 1,
      lastEditIndex: 1,
      lastInitIndex: -1
    }
    tab.isSaved = false
    harness.handlers.get('mt::tab-saved')?.({}, tab.id)

    expect({ isSaved: tab.isSaved, lastSavedHistoryId: tab.lastSavedHistoryId }).toEqual({
      isSaved: false,
      lastSavedHistoryId: 7
    })
  })

  it('does not let an older autosave acknowledgement suppress a newer autosave', () => {
    vi.useFakeTimers()
    const tab = makeTab()
    const store = seedStore(tab)
    usePreferencesStore().$patch({ autoSaveDelay: 25 })

    store.HANDLE_AUTO_SAVE({
      id: tab.id,
      filename: tab.filename,
      markdown: tab.markdown,
      options: {
        adjustLineEndingOnSave: tab.adjustLineEndingOnSave,
        encoding: tab.encoding,
        lineEnding: tab.lineEnding,
        trimTrailingNewline: tab.trimTrailingNewline
      },
      pathname: String(tab.pathname)
    })
    vi.advanceTimersByTime(25)

    tab.markdown = 'second version'
    tab.isSaved = false
    store.HANDLE_AUTO_SAVE({
      id: tab.id,
      filename: tab.filename,
      markdown: tab.markdown,
      options: {
        adjustLineEndingOnSave: tab.adjustLineEndingOnSave,
        encoding: tab.encoding,
        lineEnding: tab.lineEnding,
        trimTrailingNewline: tab.trimTrailingNewline
      },
      pathname: String(tab.pathname)
    })
    harness.handlers.get('mt::tab-saved')?.({}, tab.id)
    vi.advanceTimersByTime(25)

    const saveCalls = harness.send.mock.calls.filter((call) => call[0] === 'mt::response-file-save')
    expect(saveCalls).toHaveLength(2)
    expect(saveCalls[1]?.[4]).toBe('second version')
  })
})
