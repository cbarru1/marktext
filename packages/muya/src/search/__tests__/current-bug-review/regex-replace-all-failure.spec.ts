import type Content from '../../../block/base/content';
import { describe, expect, it } from 'vitest';
import { Search } from '../../index';

describe('current bug review — regex replace-all failure (delete this directory when fixed)', () => {
    it('expands capture groups independently for every match', () => {
        const block = {
            text: 'foo bar',
            isContent: () => true,
            update: () => {},
            parent: null,
            focusHandler: () => {},
            blurHandler: () => {},
        } as unknown as Content;
        const muya = {
            editor: {
                scrollPage: {
                    depthFirstTraverse: (visitor: (node: Content) => void) => visitor(block),
                },
            },
        } as unknown as ConstructorParameters<typeof Search>[0];
        const search = new Search(muya);

        search.search('([a-z]+)', { isRegexp: true });
        search.replace('<$1>', { isSingle: false, isRegexp: true });

        expect(block.text).toBe('<foo> <bar>');
    });
});
