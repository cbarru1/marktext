import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getPageTitle } from '../../utils/paste';

describe('current privacy review — pasted URL network failures (delete this directory when fixed)', () => {
    const fetchMock = vi.fn(() =>
        Promise.resolve({
            status: 200,
            headers: { get: () => 'text/html' },
            text: () => Promise.resolve('<title>Private service</title>'),
        }),
    );

    beforeEach(() => {
        vi.stubGlobal('navigator', { onLine: true, userAgent: 'test' });
        vi.stubGlobal('fetch', fetchMock);
        fetchMock.mockClear();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it.each([
        'http://127.0.0.1/admin',
        'http://localhost/admin',
        'http://[::1]/admin',
    ])('does not request a loopback service when pasting %s', async (url) => {
        await getPageTitle(url);

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it.each([
        'http://10.0.0.5/admin',
        'http://172.16.0.5/admin',
        'http://192.168.1.5/admin',
    ])('does not request a private-network service when pasting %s', async (url) => {
        await getPageTitle(url);

        expect(fetchMock).not.toHaveBeenCalled();
    });
});
