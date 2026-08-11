import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const harness = vi.hoisted(() => {
  const handlers = new Map<string, (...args: unknown[]) => unknown>()
  const send = vi.fn()
  const invoke = vi.fn(() => Promise.resolve(true))
  const on = vi.fn((channel: string, handler: (...args: unknown[]) => unknown) => {
    handlers.set(channel, handler)
  })

  const w = globalThis as unknown as {
    window?: Record<string, unknown>
  }
  w.window ??= {}
  Object.assign(w.window, {
    path: {
      sep: '/',
      dirname: (p: string) => p.slice(0, p.lastIndexOf('/')) || '/',
      basename: (p: string) => p.slice(p.lastIndexOf('/') + 1),
      join: (...parts: string[]) => parts.join('/').replace(/\/+/g, '/'),
      normalize: (p: string) => p,
      relative: (from: string, to: string) => to.replace(`${from}/`, ''),
      resolve: (...parts: string[]) => parts.join('/').replace(/\/+/g, '/'),
      isAbsolute: (p: string) => p.startsWith('/'),
      extname: (p: string) => p.slice(p.lastIndexOf('.'))
    },
    fileUtils: {
      isSamePathSync: (a: string, b: string) => a === b,
      isChildOfDirectory: (dir: string, child: string) => child.startsWith(`${dir}/`)
    },
    electron: {
      clipboard: { writeText: vi.fn() },
      ipcRenderer: { send, invoke, on }
    },
    marktext: { env: { windowId: 1 } },
    DIRNAME: ''
  })

  return { handlers, invoke, on, send }
})

vi.mock('@/services/notification', () => ({
  default: { notify: vi.fn(), name: 'notify' }
}))

import bus from '@/bus'
import { useEditorStore } from '@/store/editor'
import { usePreferencesStore } from '@/store/preferences'
import type { IFileState } from '@shared/types/files'

const makeTab = (overrides: Partial<IFileState> = {}): IFileState =>
  ({
    id: 'tab-1',
    filename: 'note.md',
    pathname: '/project/note.md',
    markdown: 'saved text',
    isSaved: false,
    encoding: { encoding: 'utf8', isBom: false },
    lineEnding: 'lf',
    adjustLineEndingOnSave: false,
    trimTrailingNewline: 0,
    history: { stack: [{ id: 7 }], index: 0, lastEditIndex: 0, lastInitIndex: -1 },
    lastSavedHistoryId: 7,
    cursor: null,
    wordCount: { paragraph: 1, word: 2, character: 9, all: 10 },
    searchMatches: { index: -1, matches: [], value: '' },
    scrollTop: 0,
    muyaIndexCursor: null,
    notifications: [],
    ...overrides
  }) as IFileState

const seedStore = (tab: IFileState) => {
  const store = useEditorStore()
  store.tabs = [tab]
  store.tabIdToIndex = { [tab.id]: 0 }
  store.currentFile = tab
  return store
}

describe('CURRENT BUG REVIEW — editor store failures (delete this directory when fixed)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    harness.handlers.clear()
    harness.invoke.mockClear()
    harness.on.mockClear()
    harness.send.mockClear()
    bus.all.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
    bus.all.clear()
  })

  it('flushes a queued edit into the recovery snapshot before the window closes', async() => {
    const tab = makeTab({ isSaved: true, markdown: 'stale text' })
    const store = seedStore(tab)
    const flush = vi.fn(() => {
      tab.markdown = 'stale text plus queued keystroke'
      tab.isSaved = false
    })
    bus.on('flush-active-editor', flush)
    store.LISTEN_FOR_CLOSE()

    harness.handlers.get('mt::ask-for-close')?.({})
    await vi.waitFor(() => expect(harness.invoke).toHaveBeenCalled())

    expect(flush).toHaveBeenCalledOnce()
    expect(harness.invoke).toHaveBeenCalledWith(
      'update-buffer-state',
      expect.objectContaining({
        tabs: expect.arrayContaining([
          expect.objectContaining({ markdown: 'stale text plus queued keystroke' })
        ])
      })
    )
    expect(harness.send).toHaveBeenCalledWith('mt::close-window')
  })

  it('flushes a queued edit before closing a tab that still appears saved', () => {
    const tab = makeTab({ isSaved: true, markdown: 'stale text' })
    const store = seedStore(tab)
    const flush = vi.fn(() => {
      tab.markdown = 'stale text plus queued keystroke'
      tab.isSaved = false
    })
    bus.on('flush-active-editor', flush)

    store.CLOSE_TAB(tab)

    expect(flush).toHaveBeenCalledOnce()
    expect(store.tabs.some((candidate) => candidate.id === tab.id)).toBe(true)
    expect(harness.send).toHaveBeenCalledWith(
      'mt::save-and-close-tabs',
      expect.arrayContaining([
        expect.objectContaining({ markdown: 'stale text plus queued keystroke' })
      ])
    )
  })

  it('preserves the dirty state when a file is only renamed or moved', () => {
    const tab = makeTab({ isSaved: false })
    const store = seedStore(tab)
    store.LISTEN_FOR_SET_PATHNAME()

    harness.handlers.get('mt::set-pathname')?.({}, {
      id: tab.id,
      pathname: '/project/renamed.md',
      filename: 'renamed.md'
    })

    expect(tab.isSaved).toBe(false)
  })

  it('records the current history id when a new/save-as path acknowledges a save', () => {
    const tab = makeTab({
      pathname: '',
      isSaved: false,
      history: { stack: [{ id: 11 }], index: 0, lastEditIndex: 0, lastInitIndex: -1 },
      lastSavedHistoryId: 0
    })
    const store = seedStore(tab)
    store.LISTEN_FOR_SET_PATHNAME()

    harness.handlers.get('mt::set-pathname')?.({}, {
      id: tab.id,
      pathname: '/project/first-save.md',
      filename: 'first-save.md'
    })

    expect(tab.lastSavedHistoryId).toBe(11)
  })

  it('does not clear existing unsaved edits when changing line endings', () => {
    const tab = makeTab({ isSaved: false, lineEnding: 'lf' })
    const store = seedStore(tab)

    store.SET_LINE_ENDING('crlf')

    expect(tab.isSaved).toBe(false)
  })

  it('does not clear existing unsaved edits when changing encoding', () => {
    const tab = makeTab({ isSaved: false })
    const store = seedStore(tab)
    store.LISTEN_FOR_SET_ENCODING()

    bus.emit('mt::set-file-encoding', 'utf16le')

    expect(tab.isSaved).toBe(false)
  })

  it('does not clear existing unsaved edits when changing trailing-newline policy', () => {
    const tab = makeTab({ isSaved: false, trimTrailingNewline: 0 })
    const store = seedStore(tab)
    store.LISTEN_FOR_SET_FINAL_NEWLINE()

    bus.emit('mt::set-final-newline', 1)

    expect(tab.isSaved).toBe(false)
  })

  it('updates paths of open files below a folder renamed in the sidebar', () => {
    const tab = makeTab({ pathname: '/project/old-folder/note.md' })
    const store = seedStore(tab)

    store.RENAME_IF_NEEDED({ src: '/project/old-folder', dest: '/project/new-folder' })

    expect(tab.pathname).toBe('/project/new-folder/note.md')
  })

  it('retargets a pending autosave after a sidebar file rename', () => {
    vi.useFakeTimers()
    const tab = makeTab({ pathname: '/project/old.md', filename: 'old.md', isSaved: false })
    const store = seedStore(tab)
    usePreferencesStore().$patch({ autoSaveDelay: 50 })

    store.HANDLE_AUTO_SAVE({
      id: tab.id,
      filename: tab.filename,
      pathname: tab.pathname,
      markdown: tab.markdown,
      options: {
        encoding: tab.encoding,
        lineEnding: tab.lineEnding,
        adjustLineEndingOnSave: tab.adjustLineEndingOnSave,
        trimTrailingNewline: tab.trimTrailingNewline
      }
    })
    store.RENAME_IF_NEEDED({ src: '/project/old.md', dest: '/project/new.md' })

    vi.advanceTimersByTime(50)

    expect(harness.send).toHaveBeenCalledWith(
      'mt::response-file-save',
      tab.id,
      'new.md',
      '/project/new.md',
      tab.markdown,
      expect.any(Object),
      expect.anything()
    )
  })
})
