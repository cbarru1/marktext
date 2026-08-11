import { beforeEach, describe, expect, it, vi } from 'vitest'

type IpcCallback = (...args: unknown[]) => unknown

const harness = vi.hoisted(() => ({
  handlers: new Map<string, IpcCallback>(),
  loadTranslations: vi.fn(() => ({ secret: 'synthetic-test-value' }))
}))

vi.mock('electron', () => ({
  ipcMain: {
    handle: vi.fn((channel: string, callback: IpcCallback) => {
      harness.handlers.set(channel, callback)
    })
  }
}))

vi.mock('common/i18n', () => ({
  loadTranslations: harness.loadTranslations,
  getSupportedLanguages: vi.fn(() => ['en']),
  isLanguageSupported: vi.fn((language: string) => language === 'en')
}))

import { registerI18nHandlers } from 'main_renderer/ipc/i18n'

const getLoadHandler = (): IpcCallback => {
  const handler = harness.handlers.get('mt::i18n::load')
  if (!handler) throw new Error('Translation IPC handler was not registered')
  return handler
}

describe('CURRENT INJECTION REVIEW — locale path injection (delete this directory when fixed)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    harness.handlers.clear()
    registerI18nHandlers()
  })

  it('rejects traversal strings before constructing a locale filename', async() => {
    const load = getLoadHandler()

    await load({}, '../../secrets')

    expect(harness.loadTranslations).not.toHaveBeenCalled()
  })
})
