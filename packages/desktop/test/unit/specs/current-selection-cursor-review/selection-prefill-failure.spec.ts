import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  const globalWithWindow = globalThis as unknown as { window?: Record<string, unknown> }
  globalWithWindow.window ??= {}
  Object.assign(globalWithWindow.window, {
    path: { sep: '/', dirname: (pathname: string) => pathname },
    marktext: { env: { windowId: 1 } },
    electron: {
      clipboard: { writeText: vi.fn() },
      ipcRenderer: { send: vi.fn(), on: vi.fn(), invoke: vi.fn() }
    }
  })
})

vi.mock('@/services/notification', () => ({
  default: { notify: vi.fn(), name: 'notify' }
}))

import { useEditorStore } from '@/store/editor'

describe('CURRENT SELECTION/CURSOR REVIEW — find prefill state (delete this directory when fixed)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('clears stale selected text when the caret moves into an empty block', () => {
    const store = useEditorStore()
    const tab = {
      id: 'selection-tab',
      searchMatches: {
        matches: [],
        index: -1,
        value: 'previous selection'
      }
    }
    store.currentFile = tab as unknown as typeof store.currentFile

    store.SELECTION_CHANGE({
      start: { key: 'empty-block', offset: 0, block: { text: '' } },
      end: { key: 'empty-block', offset: 0, block: { text: '' } },
      affiliation: []
    } as never)

    expect(tab.searchMatches.value).toBe('')
  })
})
