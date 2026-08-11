import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

describe('CURRENT LINT REVIEW — desktop ESLint failures (delete this directory when fixed)', () => {
  it('has no ESLint errors or warnings in the root lint scope', async() => {
    const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../../..')
    const eslint = new ESLint({
      cwd: repositoryRoot,
      cache: false
    })

    const results = await eslint.lintFiles(['.'])
    const findings = results.flatMap(result =>
      result.messages.map(message => {
        const relativePath = result.filePath.slice(repositoryRoot.length + 1)
        return `${relativePath}:${message.line}:${message.column} ${message.ruleId ?? 'eslint'} — ${message.message}`
      })
    )

    expect(
      findings,
      `Expected a clean root lint run, but found ${findings.length} issue(s):\n${findings.join('\n')}`
    ).toHaveLength(0)
  }, 60_000)
})
