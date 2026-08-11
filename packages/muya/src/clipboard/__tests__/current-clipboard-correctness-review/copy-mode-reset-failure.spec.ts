import type { Muya } from '../../../muya';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CopyType } from '../../types';

vi.mock('../../../utils/prism/index', () => ({
    default: {},
    walkTokens: () => null,
    loadedLanguages: new Set(),
    transformAliasToOrigin: (value: string) => value,
    loadLanguage: () => null,
    search: () => [],
}));

const Clipboard = (await import('../../index')).default;

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('current clipboard correctness review — copy mode cleanup (delete this directory when fixed)', () => {
    it('restores normal copy mode when the browser copy command throws', () => {
        vi.stubGlobal('document', {
            execCommand: vi.fn(() => {
                throw new Error('clipboard unavailable');
            }),
        });
        const clipboard = new Clipboard({} as Muya);

        expect(() => clipboard.copyAsMarkdown()).toThrow('clipboard unavailable');

        expect(clipboard.copyType).toBe(CopyType.NORMAL);
    });
});
