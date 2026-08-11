import type Content from '../../../block/base/content';
import type Parent from '../../../block/base/parent';
import type { Muya } from '../../../muya';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../utils/prism/index', () => ({
    default: {},
    walkTokens: () => null,
    loadedLanguages: new Set(),
    transformAliasToOrigin: (value: string) => value,
    loadLanguage: () => null,
    search: () => [],
}));

vi.mock('../../../utils/paste', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../../../utils/paste')>();
    return {
        ...actual,
        normalizePastedHTML: async (html: string) => html,
    };
});

const Clipboard = (await import('../../index')).default;

function makeAnchor(initialText: string, cursor: { value: number }): Content {
    const wrapper = {
        blockName: 'paragraph',
        getState: () => ({ name: 'paragraph', text: initialText }),
        remove: vi.fn(),
        parent: { insertAfter: vi.fn() },
    } as unknown as Parent;
    return {
        text: initialText,
        blockName: 'paragraph.content',
        getCursor: () => ({
            start: { offset: cursor.value },
            end: { offset: cursor.value },
        }),
        setCursor: vi.fn(),
        update: vi.fn(),
        getAnchor: () => wrapper,
    } as unknown as Content;
}

function makeClipboard(anchor: Content, clipboardFilePath: () => Promise<string>) {
    const clipboard = new Clipboard({
        options: { clipboardFilePath },
    } as unknown as Muya);
    Object.defineProperty(clipboard, 'selection', {
        get: () => ({
            image: null,
            getSelection: () => ({
                isSelectionInSameBlock: true,
                anchor: { block: anchor },
            }),
        }),
    });
    return clipboard;
}

function makePasteEvent(text: string): ClipboardEvent {
    return {
        preventDefault: vi.fn(),
        stopPropagation: vi.fn(),
        clipboardData: {
            getData: (type: string) => type === 'text/plain' ? text : '',
            files: [],
            items: [],
        },
    } as unknown as ClipboardEvent;
}

describe('current clipboard correctness review — asynchronous file probing (delete this directory when fixed)', () => {
    it('falls through to ordinary text paste when the image-path probe rejects', async () => {
        const cursor = { value: 0 };
        const anchor = makeAnchor('', cursor);
        const clipboard = makeClipboard(
            anchor,
            vi.fn().mockRejectedValue(new Error('native clipboard read failed')),
        );

        await expect(clipboard.pasteHandler(makePasteEvent('hello'))).resolves.toBeUndefined();

        expect(anchor.text).toBe('hello');
    });

    it('uses the cursor position captured by the paste event rather than a later position', async () => {
        let finishProbe: (value: string) => void = () => {};
        const probe = new Promise<string>((resolve) => {
            finishProbe = resolve;
        });
        const cursor = { value: 1 };
        const anchor = makeAnchor('abcd', cursor);
        const clipboard = makeClipboard(anchor, () => probe);

        const paste = clipboard.pasteHandler(makePasteEvent('X'));
        cursor.value = 3;
        finishProbe('');
        await paste;

        expect(anchor.text).toBe('aXbcd');
    });
});
