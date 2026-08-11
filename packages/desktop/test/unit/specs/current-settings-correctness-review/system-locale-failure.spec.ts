import { describe, expect, it, vi } from 'vitest'

const harness = vi.hoisted(() => ({
  getLocale: vi.fn(() => 'zh-HK')
}))

vi.mock('electron', () => ({
  app: { getLocale: harness.getLocale },
  BrowserWindow: { fromWebContents: vi.fn() },
  ipcMain: { emit: vi.fn(), on: vi.fn() },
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

describe('CURRENT SETTINGS CORRECTNESS REVIEW — system locale (delete this directory when fixed)', () => {
  it('selects Traditional Chinese for the Traditional Chinese Hong Kong locale', () => {
    const preferences = Object.create(Preference.prototype) as Preference

    expect(preferences._getSystemLanguage()).toBe('zh-TW')
  })
})
