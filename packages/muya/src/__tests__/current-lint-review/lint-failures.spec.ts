import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import stylelint from 'stylelint';
import { describe, expect, it } from 'vitest';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

describe('current lint review — Muya lint failures (delete this directory when fixed)', () => {
    it('has no ESLint errors or warnings', async () => {
        const eslint = new ESLint({
            cwd: packageRoot,
            cache: false,
        });

        const results = await eslint.lintFiles(['src', 'test']);
        const findings = results.flatMap(result =>
            result.messages.map(message =>
                `${result.filePath}:${message.line}:${message.column} ${message.ruleId ?? 'eslint'} — ${message.message}`,
            ),
        );

        expect(
            findings,
            `Expected a clean Muya ESLint run, but found ${findings.length} issue(s):\n${findings.join('\n')}`,
        ).toHaveLength(0);
    }, 90_000);

    it('has no Stylelint errors or warnings', async () => {
        const result = await stylelint.lint({
            cwd: packageRoot,
            files: 'src/**/*.css',
        });
        const findings = result.results.flatMap(fileResult =>
            fileResult.warnings.map(warning =>
                `${fileResult.source}:${warning.line}:${warning.column} ${warning.rule} — ${warning.text}`,
            ),
        );

        expect(
            findings,
            `Expected a clean Muya Stylelint run, but found ${findings.length} issue(s):\n${findings.join('\n')}`,
        ).toHaveLength(0);
    }, 90_000);
});
