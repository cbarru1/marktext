import { describe, expect, it } from 'vitest'
import { editorWinOptions, preferencesWinOptions } from 'main_renderer/config'

describe('CURRENT SECURITY REVIEW — BrowserWindow security failures (delete this directory when fixed)', () => {
  it.each([
    ['editor', editorWinOptions],
    ['preferences', preferencesWinOptions]
  ])('keeps Chromium web security enabled for the %s window', (_name, options) => {
    expect(options.webPreferences?.webSecurity).toBe(true)
  })
})
