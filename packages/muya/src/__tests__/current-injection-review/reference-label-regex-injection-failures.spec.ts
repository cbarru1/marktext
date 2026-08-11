import { describe, expect, it, vi } from 'vitest';
import { ScrollPage } from '../../block/scrollPage';

interface IFakeContentNode {
    isContent: () => boolean;
    text: string;
    update: ReturnType<typeof vi.fn>;
}

function updateReferences(label: string, node: IFakeContentNode) {
    const scrollPage = {
        breadthFirstTraverse(callback: (candidate: IFakeContentNode) => void) {
            callback(node);
        },
    };

    ScrollPage.prototype.updateRefLinkAndImage.call(
        scrollPage as unknown as ScrollPage,
        label,
    );
}

describe('current injection review — reference-label regex injection (delete this directory when fixed)', () => {
    it('does not compile reference labels as executable regular-expression syntax', () => {
        const node = {
            isContent: () => true,
            text: '[literal]',
            update: vi.fn(),
        };

        expect(() => updateReferences('[', node)).not.toThrow();
    });

    it('matches a metacharacter-bearing reference label literally', () => {
        const node = {
            isContent: () => true,
            text: '[different-label]',
            update: vi.fn(),
        };

        updateReferences('.*', node);

        expect(node.update).not.toHaveBeenCalled();
    });
});
