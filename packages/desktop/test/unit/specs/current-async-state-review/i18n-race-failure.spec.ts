import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'

interface DeferredTranslation {
  promise: Promise<Record<string, unknown>>
  resolve: (translation: Record<string, unknown>) => void
}

const deferred = (): DeferredTranslation => {
  let resolve: DeferredTranslation['resolve'] = () => {}
  const promise = new Promise<Record<string, unknown>>((_resolve) => {
    resolve = _resolve
  })
  return { promise, resolve }
}

const testWindow = window as unknown as {
  i18nUtils?: { loadTranslations: Mock }
}

describe('CURRENT ASYNC STATE REVIEW - language races (delete this directory when fixed)', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    delete testWindow.i18nUtils
  })

  it('keeps the most recently requested language when an older load finishes last', async() => {
    const french = deferred()
    const german = deferred()
    testWindow.i18nUtils = {
      loadTranslations: vi.fn((locale: string) => {
        return locale === 'fr' ? french.promise : german.promise
      })
    }
    const { getCurrentLanguage, setLanguage } = await import('@/i18n')

    const frenchRequest = setLanguage('fr')
    const germanRequest = setLanguage('de')
    german.resolve({ language: 'Deutsch' })
    await germanRequest
    french.resolve({ language: 'Français' })
    await frenchRequest

    expect(getCurrentLanguage()).toBe('de')
  })
})
