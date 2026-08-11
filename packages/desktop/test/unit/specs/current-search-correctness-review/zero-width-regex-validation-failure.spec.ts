import { computed, nextTick, ref, watch } from 'vue'
import { dirname, resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { fileURLToPath } from 'node:url'
import { parse, compileScript } from 'vue/compiler-sfc'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const here = dirname(fileURLToPath(import.meta.url))
const vuePath = resolve(here, '../../../../src/renderer/src/components/search/index.vue')

interface Bindings {
  isRegexp: { value: boolean }
  searchErrorMsg: { value: string }
  searchFn: () => void
  searchValue: { value: string }
}

const loadComponent = (deps: Record<string, unknown>) => {
  const source = readFileSync(vuePath, 'utf8')
  const { descriptor } = parse(source)
  const compiled = compileScript(descriptor, { id: 'search-correctness-test' })
  const noImports = compiled.content
    .split('\n')
    .filter((line) => !/^\s*import\s/.test(line))
    .join('\n')
  const javascript = ts.transpileModule(noImports, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
  }).outputText

  // eslint-disable-next-line no-new-func
  const factory = new Function(
    '__deps',
    'exports',
    'module',
    `const { _defineComponent, ref, computed, watch, onMounted, onBeforeUnmount,
      nextTick, bus, FindCaseIcon, FindWordIcon, FindRegexIcon, useEditorStore,
      storeToRefs, useI18n, debounce, ArrowDown, ArrowUp, RefreshRight, Switch } = __deps
    ${javascript}
    return module.exports`
  ) as (deps: Record<string, unknown>, exports: object, module: object) => {
    default: { setup: (props: unknown, context: { expose: () => void }) => Bindings }
  }
  const module = { exports: {} as Record<string, unknown> }
  return factory(deps, module.exports, module).default
}

describe('CURRENT SEARCH CORRECTNESS REVIEW — zero-width regex validation (delete this directory when fixed)', () => {
  it('rejects a lookahead that produces zero-width matches before sending it to the editor', () => {
    const emit = vi.fn()
    const currentFile = ref(null)
    const component = loadComponent({
      _defineComponent: (options: unknown) => options,
      ref,
      computed,
      watch,
      nextTick,
      onMounted: () => {},
      onBeforeUnmount: () => {},
      bus: { on: () => {}, off: () => {}, emit },
      FindCaseIcon: {},
      FindWordIcon: {},
      FindRegexIcon: {},
      ArrowDown: {},
      ArrowUp: {},
      RefreshRight: {},
      Switch: {},
      useEditorStore: () => new Proxy({}, { get: () => () => {} }),
      storeToRefs: () => ({ currentFile }),
      useI18n: () => ({ t: (key: string) => key }),
      debounce: (fn: (...args: unknown[]) => unknown) => fn
    })
    const bindings = component.setup({}, { expose: () => {} })

    bindings.isRegexp.value = true
    bindings.searchValue.value = '(?=a)'
    bindings.searchFn()

    expect(bindings.searchErrorMsg.value).toBe('search.regexMatchEmpty')
    expect(emit).not.toHaveBeenCalledWith('searchValue', expect.anything())
  })
})
