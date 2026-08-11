// @vitest-environment happy-dom

import type Parent from '../../../block/base/parent';
import type { Muya } from '../../../muya';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BLOCK_DOM_PROPERTY } from '../../../config';
import EventCenter from '../../../event';

const createdBlocks: Array<{
    text: string;
    insertedBefore: boolean;
    insertedAfter: boolean;
}> = [];

vi.mock('../../../block/scrollPage', () => ({
    ScrollPage: {
        loadBlock: () => ({
            create: (_muya: unknown, state: { text: string }) => {
                const record = {
                    text: state.text,
                    insertedBefore: false,
                    insertedAfter: false,
                };
                createdBlocks.push(record);
                return {
                    record,
                    firstContentInDescendant: () => ({ setCursor: vi.fn() }),
                };
            },
        }),
    },
}));

const { attachDragDropImageHandlers } = await import('../../dragDropImage');

interface IMockMuya {
    eventCenter: EventCenter;
    domNode: HTMLElement;
    options: {
        imageAction?: (state: { src: string; alt: string; title: string }) => Promise<string>;
        getPathForFile?: (file: File) => string;
    };
    editor: { inlineRenderer: { renderer: { urlMap: Map<string, string> } } };
}

function makeAnchor(anchorDom: HTMLElement): Parent {
    const parent = {
        insertBefore: (newBlock: { record?: { insertedBefore: boolean } }) => {
            if (newBlock.record)
                newBlock.record.insertedBefore = true;
        },
        insertAfter: (newBlock: { record?: { insertedAfter: boolean } }) => {
            if (newBlock.record)
                newBlock.record.insertedAfter = true;
        },
    };
    return { domNode: anchorDom, parent } as unknown as Parent;
}

function makeDropTarget(muya: IMockMuya): HTMLElement {
    const contentDom = document.createElement('span');
    contentDom.classList.add('mu-content');
    muya.domNode.appendChild(contentDom);

    const anchorDom = document.createElement('div');
    anchorDom.getBoundingClientRect = () =>
        ({ top: 0, left: 0, width: 100, height: 40 }) as DOMRect;
    const anchor = makeAnchor(anchorDom);
    (contentDom as unknown as Record<string, unknown>)[BLOCK_DOM_PROPERTY] = {
        outMostBlock: anchor,
    };
    return contentDom;
}

function makeMuya(options: IMockMuya['options'] = {}): IMockMuya {
    const domNode = document.createElement('div');
    document.body.appendChild(domNode);
    return {
        eventCenter: new EventCenter(),
        domNode,
        options,
        editor: { inlineRenderer: { renderer: { urlMap: new Map() } } },
    };
}

function dropEvent(target: HTMLElement, dataTransfer: DataTransfer): DragEvent {
    const event = new DragEvent('drop', { bubbles: true });
    Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
    Object.defineProperty(event, 'target', { value: target });
    Object.defineProperty(event, 'clientY', { value: 5 });
    return event;
}

async function flushMicrotasks(): Promise<void> {
    for (let i = 0; i < 5; i++)
        await Promise.resolve();
}

afterEach(() => {
    createdBlocks.length = 0;
    document.body.innerHTML = '';
});

describe('current drag-and-drop review — image payload compatibility (delete this directory when fixed)', () => {
    it('escapes a dropped local image path before writing a Markdown destination', () => {
        const getPathForFile = vi.fn().mockReturnValue('/my photos/(draft)#one.png');
        const muya = makeMuya({ getPathForFile });
        const target = makeDropTarget(muya);
        attachDragDropImageHandlers(muya as unknown as Muya);
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(new File(['image'], 'one.png', { type: 'image/png' }));

        muya.domNode.dispatchEvent(dropEvent(target, dataTransfer));

        expect(createdBlocks).toHaveLength(1);
        expect(createdBlocks[0].text)
            .toBe('![one.png](/my%20photos/%28draft%29%23one.png)');
    });

    it('accepts a dropped image whose operating system omitted its MIME type', () => {
        const getPathForFile = vi.fn().mockReturnValue('/images/photo.png');
        const muya = makeMuya({ getPathForFile });
        const target = makeDropTarget(muya);
        attachDragDropImageHandlers(muya as unknown as Muya);
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(new File(['image'], 'photo.png', { type: '' }));

        muya.domNode.dispatchEvent(dropEvent(target, dataTransfer));

        expect(createdBlocks).toHaveLength(1);
        expect(createdBlocks[0].text).toBe('![photo.png](/images/photo.png)');
    });

    it('accepts a browser image drag that also provides a text/plain flavor', async () => {
        const url = 'https://example.com/photo.png';
        const muya = makeMuya();
        const target = makeDropTarget(muya);
        attachDragDropImageHandlers(muya as unknown as Muya);
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(url, 'text/uri-list');
        dataTransfer.items.add(`<img src="${url}">`, 'text/html');
        dataTransfer.items.add(url, 'text/plain');

        muya.domNode.dispatchEvent(dropEvent(target, dataTransfer));
        await flushMicrotasks();

        expect(createdBlocks).toHaveLength(1);
        expect(createdBlocks[0].text).toBe(`![](${url})`);
    });
});
