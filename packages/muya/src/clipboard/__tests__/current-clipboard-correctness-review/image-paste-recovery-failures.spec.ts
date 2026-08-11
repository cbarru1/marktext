import type Content from '../../../block/base/content';
import type { Muya } from '../../../muya';
import type Clipboard from '../../index';
import { describe, expect, it, vi } from 'vitest';
import { pasteImageSrc, tryPasteImage } from '../../pasteImage';

function makeAnchor(): Content {
    return {
        text: '',
        getCursor: () => ({
            start: { offset: 0 },
            end: { offset: 0 },
        }),
        setCursor: vi.fn(),
    } as unknown as Content;
}

describe('current clipboard correctness review — image paste recovery (delete this directory when fixed)', () => {
    it('falls through when clipboard bitmap bytes cannot be read', async () => {
        const anchor = makeAnchor();
        const unreadableImage = {
            type: 'image/png',
            arrayBuffer: vi.fn().mockRejectedValue(new Error('read failed')),
        } as unknown as File;
        const clipboard = {
            muya: { options: {} },
        } as unknown as Clipboard;

        await expect(tryPasteImage(clipboard, anchor, unreadableImage)).resolves.toBe(false);

        expect(anchor.text).toBe('');
    });

    it('removes the loading state and keeps the source image when imageAction rejects', async () => {
        const anchor = makeAnchor();
        const clipboard = {
            muya: {
                options: {
                    imageAction: vi.fn().mockRejectedValue(new Error('upload failed')),
                },
                editor: { activeContentBlock: anchor },
            } as unknown as Muya,
            selection: {
                getSelection: () => ({ anchor: { block: anchor } }),
            },
        } as unknown as Clipboard;

        await expect(pasteImageSrc(clipboard, '/tmp/photo.png')).resolves.toBeUndefined();

        expect(anchor.text).toBe('![](/tmp/photo.png)');
    });
});
