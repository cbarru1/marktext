// @vitest-environment happy-dom

import type Format from '../../../block/base/format';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Muya } from '../../../muya';

const bootedHosts: HTMLElement[] = [];

beforeEach(() => {
    window.MUYA_VERSION = 'test';
});

afterEach(() => {
    while (bootedHosts.length)
        bootedHosts.pop()!.remove();
    document.getSelection()?.removeAllRanges();
    delete (window as Partial<Window>).MUYA_VERSION;
});

function bootMuya(markdown: string): Muya {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const muya = new Muya(host, { markdown } as ConstructorParameters<typeof Muya>[1]);
    muya.init();
    bootedHosts.push(muya.domNode);
    return muya;
}

function firstContent(muya: Muya): Format {
    return muya.editor.scrollPage!.firstContentInDescendant() as unknown as Format;
}

function historyDepths(muya: Muya): { undo: number; redo: number } {
    return {
        // @ts-expect-error — inspect private stacks to verify transactional replay.
        undo: muya.editor.history._stack.undo.length,
        // @ts-expect-error — inspect private stacks to verify transactional replay.
        redo: muya.editor.history._stack.redo.length,
    };
}

async function editText(muya: Muya, text: string): Promise<void> {
    const content = firstContent(muya) as unknown as {
        text: string;
        checkInlineUpdate: () => void;
    };
    content.text = text;
    content.checkInlineUpdate();
    await vi.waitFor(() => expect(historyDepths(muya).undo).toBe(1));
}

describe('current history correctness review — failed replay rollback (delete this directory when fixed)', () => {
    it('keeps an undo entry on the undo stack when applying it throws', async () => {
        const muya = bootMuya('seed\n');
        await editText(muya, 'seedX');
        vi.spyOn(muya.editor, 'updateContents').mockImplementationOnce(() => {
            throw new Error('simulated undo replay failure');
        });

        expect(() => muya.undo()).toThrow('simulated undo replay failure');

        expect(muya.getMarkdown()).toContain('seedX');
        expect(historyDepths(muya)).toEqual({ undo: 1, redo: 0 });
    });

    it('keeps a redo entry on the redo stack when applying it throws', async () => {
        const muya = bootMuya('seed\n');
        await editText(muya, 'seedX');
        muya.undo();
        expect(historyDepths(muya)).toEqual({ undo: 0, redo: 1 });
        vi.spyOn(muya.editor, 'updateContents').mockImplementationOnce(() => {
            throw new Error('simulated redo replay failure');
        });

        expect(() => muya.redo()).toThrow('simulated redo replay failure');

        expect(muya.getMarkdown().trim()).toBe('seed');
        expect(historyDepths(muya)).toEqual({ undo: 0, redo: 1 });
    });
});
