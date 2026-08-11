import type { IMatch } from '../../types';
import { describe, expect, it } from 'vitest';
import { buildRegexValue, matchString } from '../../../utils/search';

function makeMatch(match: string, subMatches: string[]): IMatch {
    return {
        block: null as unknown as IMatch['block'],
        start: 0,
        end: match.length,
        match,
        subMatches,
    };
}

describe('current search correctness review — matching and captures (delete this directory when fixed)', () => {
    it('searches for braces literally when regular-expression mode is disabled', () => {
        const matches = matchString('a{2} then aa', 'a{2}', {
            isRegexp: false,
            isCaseSensitive: true,
        });

        expect(matches.map(({ match, index }) => ({ match, index }))).toEqual([
            { match: 'a{2}', index: 0 },
        ]);
    });

    it('finds a standalone Unicode word in whole-word mode', () => {
        const matches = matchString('café caféine', 'café', {
            isWholeWord: true,
            isCaseSensitive: true,
        });

        expect(matches.map(({ match, index }) => ({ match, index }))).toEqual([
            { match: 'café', index: 0 },
        ]);
    });

    it('expands a two-digit capture-group reference as one token', () => {
        const match = makeMatch('abcdefghij', [
            'a',
            'b',
            'c',
            'd',
            'e',
            'f',
            'g',
            'h',
            'i',
            'j',
        ]);

        expect(buildRegexValue(match, '<$10>')).toBe('<j>');
    });

    it('expands an unmatched optional capture to an empty string', () => {
        const match = makeMatch('b', [undefined as unknown as string]);

        expect(buildRegexValue(match, '<$1>')).toBe('<>');
    });
});
