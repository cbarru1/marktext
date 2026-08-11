import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => {
  const handlers = new Map<string, (...args: unknown[]) => unknown>()
  const invoke = vi.fn<(...args: unknown[]) => Promise<unknown>>()
  const send = vi.fn()
  const on = vi.fn((channel: string, handler: (...args: unknown[]) => unknown) => {
    handlers.set(channel, handler)
  })

  const globalWithWindow = globalThis as unknown as { window?: Record<string, unknown> }
  globalWithWindow.window ??= {}
  Object.assign(globalWithWindow.window, {
    DIRNAME: '',
    path: {
      sep: '/',
      dirname: (pathname: string) => pathname.slice(0, pathname.lastIndexOf('/')) || '/',
      basename: (pathname: string) => pathname.slice(pathname.lastIndexOf('/') + 1),
      join: (...parts: string[]) => parts.join('/').replace(/\/+/g, '/'),
      normalize: (pathname: string) => pathname,
      relative: (from: string, to: string) => to.replace(`${from}/`, ''),
      resolve: (...parts: string[]) => parts.join('/').replace(/\/+/g, '/'),
      isAbsolute: (pathname: string) => pathname.startsWith('/'),
      extname: (pathname: string) => pathname.slice(pathname.lastIndexOf('.'))
    },
    fileUtils: {
      isSamePathSync: (left: string, right: string) => left === right,
      isChildOfDirectory: (directory: string, child: string) =>
        child.startsWith(`${directory}/`)
    },
    electron: {
      clipboard: { writeText: vi.fn() },
      ipcRenderer: { invoke, on, send }
    },
    marktext: { env: { windowId: 1 } }
  })

  return { handlers, invoke, on, send }
})

vi.mock('@/services/notification', () => ({
  default: { notify: vi.fn(), name: 'notify' }
}))

import { useEditorStore } from '@/store/editor'
import { usePreferencesStore } from '@/store/preferences'
import type { IFileState } from '@shared/types/files'

const makeTab = (overrides: Partial<IFileState> = {}): IFileState =>
  ({
    id: 'tab-1',
    filename: 'draft.md',
    pathname: '/notes/draft.md',
    markdown: 'irreplaceable draft',
    isSaved: false,
    encoding: { encoding: 'utf8', isBom: false },
    lineEnding: 'lf',
    adjustLineEndingOnSave: false,
    trimTrailingNewline: 0,
    history: { stack: [], index: -1 },
    lastSavedHistoryId: 0,
    cursor: null,
    wordCount: { paragraph: 1, word: 2, character: 18, all: 18 },
    searchMatches: { index: -1, matches: [], value: '' },
    scrollTop: 0,
    muyaIndexCursor: null,
    notifications: [],
    ...overrides
  }) as IFileState

const seedUnsavedTab = () => {
  const store = useEditorStore()
  const tab = makeTab()
  store.tabs = [tab]
  store.currentFile = tab
  store.tabIdToIndex = { [tab.id]: 0 }
  usePreferencesStore().startUpAction = 'restoreAll'
  return store
}

describe('CURRENT SESSION LIFECYCLE REVIEW — startup/shutdown failures (delete this directory when fixed)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    harness.handlers.clear()
    harness.invoke.mockReset()
    harness.invoke.mockResolvedValue(true)
    harness.on.mockClear()
    harness.send.mockClear()
  })

  it('falls back to an unsaved-files confirmation when the recovery snapshot write rejects', async() => {
    harness.invoke.mockRejectedValueOnce(new Error('recovery disk is full'))
    const store = seedUnsavedTab()
    store.LISTEN_FOR_CLOSE()

    harness.handlers.get('mt::ask-for-close')?.({})
    await vi.waitFor(() => expect(harness.send).toHaveBeenCalled())

    expect(harness.send).toHaveBeenCalledWith(
      'mt::close-window-confirm',
      expect.arrayContaining([
        expect.objectContaining({ markdown: 'irreplaceable draft' })
      ])
    )
    expect(harness.send).not.toHaveBeenCalledWith('mt::close-window')
  })

  it('treats a rejected recovery update reported as false as a failed close safeguard', async() => {
    harness.invoke.mockResolvedValueOnce(false)
    const store = seedUnsavedTab()
    store.LISTEN_FOR_CLOSE()

    harness.handlers.get('mt::ask-for-close')?.({})
    await vi.waitFor(() => expect(harness.send).toHaveBeenCalled())

    expect(harness.send).toHaveBeenCalledWith(
      'mt::close-window-confirm',
      expect.arrayContaining([
        expect.objectContaining({ markdown: 'irreplaceable draft' })
      ])
    )
    expect(harness.send).not.toHaveBeenCalledWith('mt::close-window')
  })

  it('runs only one close transaction when the window emits repeated close requests', async() => {
    const store = seedUnsavedTab()
    store.LISTEN_FOR_CLOSE()
    const requestClose = harness.handlers.get('mt::ask-for-close')

    requestClose?.({})
    requestClose?.({})
    await vi.waitFor(() => expect(harness.send).toHaveBeenCalled())

    expect(harness.invoke).toHaveBeenCalledTimes(1)
    expect(harness.send).toHaveBeenCalledTimes(1)
  })

  it('selects a restored tab when the buffered current-file id is stale', () => {
    const store = useEditorStore()

    store.RESTORE_BUFFERED_STATE({
      currentFileId: 'tab-that-no-longer-exists',
      tabs: [
        makeTab({ id: 'restored-1', filename: 'first.md', pathname: '/notes/first.md' }),
        makeTab({ id: 'restored-2', filename: 'second.md', pathname: '/notes/second.md' })
      ]
    })

    expect(store.currentFile).toBe(store.tabs[0])
  })
})
