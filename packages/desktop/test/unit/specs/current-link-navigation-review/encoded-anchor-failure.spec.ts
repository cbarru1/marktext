import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  const globalWithWindow = globalThis as unknown as { window?: Record<string, unknown> }
  globalWithWindow.window ??= {}
  Object.assign(globalWithWindow.window, {
    path: { sep: '/', dirname: (pathname: string) => pathname },
    electron: {
      clipboard: { writeText: vi.fn() },
      ipcRenderer: { send: vi.fn(), on: vi.fn() }
    }
  })
})

vi.mock('@/services/notification', () => ({
  default: { notify: vi.fn(), name: 'notify' }
}))

import bus from '@/bus'
import { useEditorStore } from '@/store/editor'

describe('CURRENT LINK NAVIGATION REVIEW — encoded document anchors (delete this directory when fixed)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('decodes a percent-encoded custom element id before looking it up', () => {
    const store = useEditorStore()
    const anchor = document.createElement('a')
    const getById = vi.spyOn(document, 'getElementById').mockImplementation((id) => {
      return id === 'custom anchor' ? anchor : null
    })
    const emit = vi.spyOn(bus, 'emit')

    store.FORMAT_LINK_CLICK({ data: { href: '#custom%20anchor' }, dirname: '' })

    expect(getById).toHaveBeenCalledWith('custom anchor')
    expect(emit).toHaveBeenCalledWith('scroll-to-anchor-element', anchor)
  })
})
