import { describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => ({
  emit: vi.fn()
}))

vi.mock('electron', () => ({
  app: { getLocale: vi.fn(() => 'en') },
  BrowserWindow: { fromWebContents: vi.fn() },
  ipcMain: { emit: harness.emit, on: vi.fn() },
  nativeTheme: { shouldUseDarkColors: false }
}))

vi.mock('electron-log', () => ({
  default: { error: vi.fn(), info: vi.fn() }
}))

vi.mock('electron-store', () => ({
  default: class {}
}))

vi.mock('main_renderer/utils/internalIpc', () => ({
  onInternalChannel: vi.fn()
}))

import Preference from 'main_renderer/preferences'

describe('CURRENT SETTINGS CORRECTNESS REVIEW — batch updates (delete this directory when fixed)', () => {
  it('does not persist the first setting when a later setting in the same request is invalid', () => {
    const values: Record<string, unknown> = {
      autoSave: false,
      autoSaveDelay: 5000
    }
    const store = {
      set: vi.fn((key: string, value: unknown) => {
        if (key === 'autoSaveDelay' && (typeof value !== 'number' || value < 1000)) {
          throw new TypeError('autoSaveDelay must be at least 1000')
        }
        values[key] = value
      })
    }
    const preferences = Object.create(Preference.prototype) as Preference
    Object.defineProperty(preferences, 'store', { value: store })

    expect(() => preferences.setItems({ autoSave: true, autoSaveDelay: 50 })).toThrow()

    expect(values.autoSave).toBe(false)
  })
})
