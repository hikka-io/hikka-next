import type { QueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { contentInfoOptions } from './content-queries';

const query = `query Opening($malId: Int!) {
    filterAnimeByExternalSite(site: MAL, id: [$malId]) {
        themes {
            type
            sequence
            song {
                title { romaji native }
                staff { role artist { name { main } } }
            }
            entries { videos { nodes { audio { link } } } }
        }
    }
}`;

const song = z.object({
    title: z.object({
        romaji: z.string().nullish(),
        native: z.string().nullish(),
    }),
    staff: z
        .array(
            z.object({
                role: z.string(),
                artist: z.object({ name: z.object({ main: z.string() }) }),
            }),
        )
        .default([]),
});
const video = z.object({ audio: z.object({ link: z.string() }).nullish() });
const theme = z.object({
    type: z.string(),
    sequence: z.number().nullish(),
    song: song.nullish(),
    entries: z.array(z.object({ videos: z.object({ nodes: z.array(video) }) })),
});
const response = z.object({
    data: z.object({
        filterAnimeByExternalSite: z.array(
            z.object({ themes: z.array(theme) }),
        ),
    }),
});

// Hikka may append the Japanese title in parentheses. Keep edition names
// (e.g. "Remastered 2020") to avoid playing a different recording.
const normalize = (value: string) =>
    value
        .normalize('NFKC')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, '');

export function matchOpening(payload: unknown, title: string) {
    const { data } = response.parse(payload);
    const wanted = normalize(title);
    if (!wanted) return null;
    const openings = data.filterAnimeByExternalSite
        .flatMap((anime) => anime.themes)
        .filter((item) => item.type === 'OP')
        .sort((a, b) => (a.sequence ?? 1) - (b.sequence ?? 1));
    for (const { song, entries } of openings) {
        if (!song) continue;
        const { romaji, native } = song.title;
        const names = [romaji, native, [romaji, native].join(' ')];
        if (!names.some((name) => name && normalize(name) === wanted)) continue;
        const url = entries
            .flatMap((entry) => entry.videos.nodes)
            .map(({ audio }) => audio?.link)
            .find((link) => link?.startsWith('https://a.animethemes.moe/'));
        if (!url) continue;
        const artists = song.staff
            .filter(({ role }) => role === 'Performance')
            .map(({ artist }) => artist.name.main);
        return { url, artist: [...new Set(artists)].join(', ') };
    }
    return null;
}

export async function loadOpening(
    client: QueryClient,
    slug: string,
    title: string,
    signal: AbortSignal,
) {
    // Reuse the detail page or poster tooltip cache. Only the public MAL id
    // goes to AnimeThemes, never the username, scores or Hikka credentials.
    const { mal_id } = await client.ensureQueryData(
        contentInfoOptions('anime', slug),
    );
    signal.throwIfAborted();
    if (!mal_id) return null;
    const result = await fetch('https://rs.animethemes.moe/graphql', {
        method: 'POST',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables: { malId: mal_id } }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
    });
    if (!result.ok) throw new Error('AnimeThemes request failed');
    return matchOpening(await result.json(), title);
}
