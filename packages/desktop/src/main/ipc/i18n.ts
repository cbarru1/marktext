import { ipcMain } from 'electron'
import { loadTranslations, getSupportedLanguages, isLanguageSupported } from 'common/i18n'

export const registerI18nHandlers = (): void => {
  ipcMain.handle('mt::i18n::load', (_e, language: string) => {
    if (typeof language !== 'string' || !isLanguageSupported(language)) return {}
    return loadTranslations(language)
  })
  ipcMain.handle('mt::i18n::supported', () => getSupportedLanguages())
  ipcMain.handle('mt::i18n::is-supported', (_e, language: string) => isLanguageSupported(language))
}
