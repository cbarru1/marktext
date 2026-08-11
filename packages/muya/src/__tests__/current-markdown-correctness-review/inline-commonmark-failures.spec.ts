// @vitest-environment happy-dom

import type { ImageToken, LinkToken } from '../../inlineRenderer/types';
import { describe, expect, it } from 'vitest';
import { tokenizer, tokensToPlainText } from '../../inlineRenderer/lexer';

function plainText(source: string): string {
    return tokensToPlainText(tokenizer(source, {
        hasBeginRules: false,
        options: { footnote: false, superSubScript: true },
    }));
}

describe('current Markdown correctness review - inline CommonMark failures (delete this directory when fixed)', () => {
    it('recognizes every CommonMark ASCII punctuation escape in the live editor lexer', () => {
        const missingEscapes = ['"', String.fromCharCode(39), '%', '&', ',', '/', ';', '=', '?', '@', '^'];
        const rendered = missingEscapes.map(char => plainText(`\\${char}`));

        expect(rendered).toEqual(missingEscapes);
    });

    it('decodes decimal and hexadecimal numeric character references', () => {
        expect([
            plainText('A &#38; B'),
            plainText('A &#x26; B'),
        ]).toEqual(['A & B', 'A & B']);
    });

    it('collapses whitespace when matching a reference-link label', () => {
        const labels = new Map([
            ['normalized label', { href: 'https://example.com', title: '' }],
        ]);

        const tokens = tokenizer('[text][normalized   label]', {
            hasBeginRules: false,
            labels,
            options: { footnote: false, superSubScript: true },
        });

        expect(tokens.some(token => token.type === 'reference_link')).toBe(true);
    });

    it('parses a parenthesized inline-link title separately from its destination', () => {
        const token = tokenizer('[text](https://example.com (Example title))', {
            hasBeginRules: false,
            options: { footnote: false, superSubScript: true },
        }).find(token => token.type === 'link') as LinkToken | undefined;

        expect(token).toMatchObject({
            href: 'https://example.com',
            title: 'Example title',
        });
    });

    it('parses a parenthesized image title separately from its source', () => {
        const token = tokenizer('![alt](image.png (Example title))', {
            hasBeginRules: false,
            options: { footnote: false, superSubScript: true },
        }).find(token => token.type === 'image') as ImageToken | undefined;

        expect(token).toMatchObject({
            src: 'image.png',
            title: 'Example title',
        });
    });
});
