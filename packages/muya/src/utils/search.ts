import type { IMatch, ISearchOption } from '../search/types';
import execAll from 'execall';

export function matchString(text: string, value: string, options: ISearchOption) {
    const { isCaseSensitive, isWholeWord, isRegexp } = options;

    const SPECIAL_CHAR_REG = /[.*+?^${}()|[\]\\]/g;

    let SEARCH_REG = null;
    let regStr = value;
    let flag = 'gu';

    if (!isCaseSensitive)
        flag += 'i';

    if (!isRegexp) {
        regStr = value.replace(SPECIAL_CHAR_REG, (p) => {
            return p === '\\' ? '\\\\' : `\\${p}`;
        });
    }

    if (isWholeWord)
        regStr = `(?<![\\p{L}\\p{N}_])${regStr}(?![\\p{L}\\p{N}_])`;

    try {
    // Add try catch expression because not all string can generate a valid RegExp. for example `\`.
        SEARCH_REG = new RegExp(regStr, flag);

        return execAll(SEARCH_REG, text);
    }
    catch {
        return [];
    }
}

export function buildRegexValue(match: IMatch, value: string) {
    return value.replace(/(?<!\\)\$(\d{1,2})/g, (group, digits: string) => {
        const index = Number.parseInt(digits);
        if (index === 0)
            return match.match;
        if (index <= match.subMatches.length)
            return match.subMatches[index - 1] ?? '';
        return group;
    });
}
