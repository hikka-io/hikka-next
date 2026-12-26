import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { configureBrowserClient } from '@hikka/api';

import { loadOpening, selectOpening } from './anime-themes';
import { contentInfoOptions } from './content-queries';

const url = 'https://a.animethemes.moe/Example-OP1.ogg';
const theme = (link = url) => ({
    type: 'OP',
    sequence: 1,
    song: {
        title: { romaji: 'Nanmonee', native: 'なんもねえ' },
        staff: [
            { role: 'Lyrics', artist: { name: { main: 'Songwriter' } } },
            {
                role: 'Performance',
                artist: { name: { main: 'Wasureranneyo' } },
            },
        ],
    },
    entries: [{ videos: { nodes: [{ audio: { link } }] } }],
});
const response = (...themes: unknown[]) => ({
    data: { filterAnimeByExternalSite: [{ themes }] },
});

describe('AnimeThemes openings', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('takes the title, artists and audio from the first opening, excluding endings', () => {
        const payload = response(
            { ...theme('https://a.animethemes.moe/ED.ogg'), type: 'ED' },
            { ...theme('https://a.animethemes.moe/OP2.ogg'), sequence: 2 },
            theme(),
        );
        expect(selectOpening(payload)).toEqual({
            title: 'Nanmonee',
            url,
            artist: 'Wasureranneyo',
        });
    });

    it('skips unusable openings and falls back to the native song title', () => {
        const payload = response(
            { ...theme(), song: null },
            theme('https://a.animethemes.moe.example.com/OP1.ogg'),
            { ...theme(), song: { title: { romaji: ' ' } } },
            {
                ...theme('https://a.animethemes.moe/OP2.ogg'),
                sequence: 2,
                song: { title: { native: 'なんもねえ' } },
            },
        );
        expect(selectOpening(payload)).toEqual({
            title: 'なんもねえ',
            url: 'https://a.animethemes.moe/OP2.ogg',
            artist: '',
        });
        expect(selectOpening(response())).toBeNull();
        expect(selectOpening(response({ ...theme(), type: 'ED' }))).toBeNull();
    });

    it('reuses the cached anime and sends only its MAL id to the external API', async () => {
        configureBrowserClient({ baseUrl: 'https://api.example.test' });
        const client = new QueryClient();
        const { queryKey } = contentInfoOptions('anime', 'example');
        client.setQueryData([...queryKey], { mal_id: 63403 });
        const fetcher = vi.fn(async (_url: string, _options: RequestInit) =>
            Response.json(response(theme())),
        );
        vi.stubGlobal('fetch', fetcher);
        const controller = new AbortController();
        expect(
            await loadOpening(client, 'example', controller.signal),
        ).toMatchObject({ url });
        expect(fetcher).toHaveBeenCalledTimes(1);
        const [endpoint, options] = fetcher.mock.calls[0];
        expect(endpoint).toBe('https://rs.animethemes.moe/graphql');
        expect(options).toMatchObject({
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            method: 'POST',
        });
        expect(JSON.parse(String(options.body)).variables).toEqual({
            malId: 63403,
        });
        controller.abort();
        await expect(
            loadOpening(client, 'example', controller.signal),
        ).rejects.toMatchObject({ name: 'AbortError' });
        expect(fetcher).toHaveBeenCalledTimes(1);
        client.clear();
    });
});
