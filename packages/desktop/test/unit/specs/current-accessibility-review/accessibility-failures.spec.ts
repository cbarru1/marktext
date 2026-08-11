import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'vue/compiler-sfc'
import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const componentsDirectory = resolve(here, '../../../../src/renderer/src/components')

const readTemplate = (relativePath: string): string => {
  const filename = resolve(componentsDirectory, relativePath)
  const source = readFileSync(filename, 'utf8')
  return parse(source, { filename }).descriptor.template?.content ?? ''
}

const startTags = (template: string): string[] => {
  return template.match(/<[\w-]+(?:\s+(?:[^"'<>]|"[^"]*"|'[^']*')*)?\s*\/?>/g) ?? []
}

const tagWithClass = (template: string, className: string): string => {
  const tag = startTags(template).find((candidate) => {
    const classes = candidate.match(/\bclass="([^"]*)"/)?.[1].split(/\s+/) ?? []
    return classes.includes(className)
  })

  expect(tag, `expected an element with class "${className}"`).toBeDefined()
  return tag ?? ''
}

const tagWithClick = (template: string, clickExpression: string): string => {
  const tag = startTags(template).find(candidate => candidate.includes(`@click="${clickExpression}"`))

  expect(tag, `expected an element with @click="${clickExpression}"`).toBeDefined()
  return tag ?? ''
}

const isNativeButton = (tag: string): boolean => /^<button\b/.test(tag)

const isKeyboardButton = (tag: string): boolean => {
  const hasButtonRole = /\brole="button"/.test(tag)
  const isFocusable = /(?:^|\s)(?::)?tabindex="?0"?/.test(tag)
  const hasKeyboardHandler = /@key(?:down|up)(?:\.[\w-]+)*=/.test(tag)
  return hasButtonRole && isFocusable && hasKeyboardHandler
}

const hasAccessibleName = (tag: string): boolean => /\b(?:aria-label|aria-labelledby|title)=/.test(tag)

describe('CURRENT ACCESSIBILITY REVIEW — keyboard and screen-reader behavior (delete this directory when fixed)', () => {
  const tabsTemplate = readTemplate('editorWithTabs/tabs.vue')
  const searchTemplate = readTemplate('search/index.vue')
  const commandPaletteTemplate = readTemplate('commandPalette/index.vue')

  it('exposes the editor tab strip and selected tab through tab semantics', () => {
    const tabList = tagWithClass(tabsTemplate, 'tabs-container')
    const tab = startTags(tabsTemplate).find(candidate => candidate.startsWith('<li')) ?? ''

    expect.soft(tabList).toMatch(/\brole="tablist"/)
    expect.soft(tab).toMatch(/\brole="tab"/)
    expect.soft(tab).toMatch(/\b:aria-selected=/)
  })

  it('makes each editor tab keyboard-focusable and keyboard-operable', () => {
    const tab = startTags(tabsTemplate).find(candidate => candidate.startsWith('<li')) ?? ''

    expect.soft(tab).toMatch(/(?:^|\s):?tabindex=/)
    expect.soft(tab).toMatch(/@key(?:down|up)(?:\.[\w-]+)*=/)
  })

  it('makes the tab close action focusable, keyboard-operable, and named', () => {
    const close = tagWithClass(tabsTemplate, 'close-icon')

    expect.soft(isNativeButton(close) || isKeyboardButton(close)).toBe(true)
    expect.soft(hasAccessibleName(close)).toBe(true)
  })

  it('makes the new-file action focusable, keyboard-operable, and named', () => {
    const newFile = tagWithClass(tabsTemplate, 'new-file')

    expect.soft(isNativeButton(newFile) || isKeyboardButton(newFile)).toBe(true)
    expect.soft(hasAccessibleName(newFile)).toBe(true)
  })

  it.each([
    ['case-sensitive', 'is-case-sensitive'],
    ['whole-word', 'is-whole-word'],
    ['regular-expression', 'is-regex']
  ])('makes the %s search toggle keyboard-operable and exposes its pressed state', (_name, className) => {
    const toggle = tagWithClass(searchTemplate, className)

    expect.soft(isNativeButton(toggle) || isKeyboardButton(toggle)).toBe(true)
    expect.soft(toggle).toMatch(/\b:aria-pressed=/)
  })

  it.each([
    ['previous', "find('prev')"],
    ['next', "find('next')"]
  ])('gives the find-%s icon button an accessible name', (_name, clickExpression) => {
    const button = tagWithClick(searchTemplate, clickExpression)

    expect(hasAccessibleName(button)).toBe(true)
  })

  it('makes the search/replace disclosure focusable, keyboard-operable, and named', () => {
    const disclosure = tagWithClass(searchTemplate, 'left-arrow')

    expect.soft(isNativeButton(disclosure) || isKeyboardButton(disclosure)).toBe(true)
    expect.soft(hasAccessibleName(disclosure)).toBe(true)
  })

  it('exposes the command palette as a combobox with an identifiable active option', () => {
    const input = tagWithClass(commandPaletteTemplate, 'search')
    const list = tagWithClass(commandPaletteTemplate, 'commands')
    const option = startTags(commandPaletteTemplate).find(candidate => candidate.startsWith('<li')) ?? ''

    expect.soft(input).toMatch(/\brole="combobox"/)
    expect.soft(input).toMatch(/\b:aria-activedescendant=/)
    expect.soft(input).toMatch(/\b(?:aria-controls|:aria-controls)=/)
    expect.soft(list).toMatch(/\brole="listbox"/)
    expect.soft(list).toMatch(/\bid=/)
    expect.soft(option).toMatch(/\brole="option"/)
    expect.soft(option).toMatch(/\b:aria-selected=/)
  })
})
