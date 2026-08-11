import { describe, expect, it } from 'vitest'
import schema from 'main_renderer/preferences/schema.json'
import defaultPreferences from '../../../../static/preference.json'

type PreferenceSchema = Record<string, { default?: unknown }>

const typedSchema = schema as PreferenceSchema

describe('CURRENT SETTINGS CORRECTNESS REVIEW — default consistency (delete this directory when fixed)', () => {
  it('validates every preference supplied by the canonical defaults file', () => {
    const unvalidatedKeys = Object.keys(defaultPreferences).filter((key) => !(key in typedSchema))

    expect(unvalidatedKeys).toEqual([])
  })

  it.each(['fileSortBy', 'wrapCodeBlocks', 'codeBlockLineNumbers', 'followSystemTheme'])(
    'uses the fresh-install default for %s when electron-store repairs an existing settings file',
    (key) => {
      expect(typedSchema[key]?.default).toEqual(
        (defaultPreferences as Record<string, unknown>)[key]
      )
    }
  )
})
