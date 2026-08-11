// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Muya } from '../../../muya';
import { SelectionDirection } from '../../types';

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

describe('current selection/cursor review — endpoint correctness (delete this directory when fixed)', () => {
    it('reports no direction for a collapsed caret', () => {
        const muya = bootMuya('hello world\n');
        const block = muya.editor.scrollPage!.firstContentInDescendant()!;

        block.setCursor(4, 4, true);
        const selection = muya.editor.selection.getSelection();

        expect(selection).not.toBeNull();
        expect(selection!.isCollapsed).toBe(true);
        expect(selection!.direction).toBe(SelectionDirection.NONE);
    });

    it('preserves the anchor and focus when restoring a backward same-block range', () => {
        const muya = bootMuya('hello world\n');
        const block = muya.editor.scrollPage!.firstContentInDescendant()!;
        const path = [...block.path];

        muya.setCursor({
            anchor: { offset: 9 },
            focus: { offset: 2 },
            anchorPath: path,
            focusPath: path,
        });
        const selection = muya.editor.selection.getSelection();

        expect(selection).not.toBeNull();
        expect(selection!.anchor.offset).toBe(9);
        expect(selection!.focus.offset).toBe(2);
        expect(selection!.direction).toBe(SelectionDirection.BACKWARD);
    });

    it('converts a content-container boundary to a character offset', () => {
        const muya = bootMuya('hello world\n');
        const block = muya.editor.scrollPage!.firstContentInDescendant()!;
        const contentDom = block.domNode!;
        const range = document.createRange();
        range.setStart(contentDom, contentDom.childNodes.length);
        range.collapse(true);
        const nativeSelection = document.getSelection()!;
        nativeSelection.removeAllRanges();
        nativeSelection.addRange(range);

        const selection = muya.editor.selection.getSelection();

        expect(selection).not.toBeNull();
        expect(selection!.anchor.offset).toBe(block.text.length);
        expect(selection!.focus.offset).toBe(block.text.length);
    });
});
