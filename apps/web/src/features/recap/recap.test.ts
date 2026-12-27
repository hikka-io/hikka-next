import { hashKey, QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    configureBrowserClient,
    createRequestClient,
    getUserDigestPrivacyQueryKey,
    HikkaApiError,
} from '@hikka/api';
import { RECAP_NAME } from '@hikka/core';

import { writeDigestPrivacy } from '@/utils/api/invalidate-content-state';
import { recapPoster } from '@/utils/api/recap-poster';

import { stitch } from './cloth';
import {
    completed,
    day,
    dayOfYear,
    days,
    duration,
    monthFills,
    monthly,
    releasePeriod,
    scoreSeries,
    scoreSource,
    sum,
    yearBins,
} from './format';
import {
    drawOrnament,
    ornament,
    rankExplanation,
    rankLabel,
    rarityLabel,
    traitName,
    traitValue,
} from './ornament';
import {
    isRecapUnavailable,
    loadRecap,
    recapOptions,
    recapPrivacyOptions,
} from './queries';
import { type Persona, recapSchema } from './types';
import {
    chapterOffset,
    chapterTop,
    inlineProgress,
    revealProgress,
    storyRange,
} from './use-progress';

const base = {
    version: 2,
    status: { anime: { completed: 3 }, manga: { completed: 1 } },
};
const january = (n: number) => [n, ...Array(11).fill(0)];
const title = {
    slug: 'test',
    title_ua: 'Назва',
    content_type: 'anime',
    image: null,
    year: 2026,
};
const card = {
    title,
    user: 7,
    community: 8.15,
    native: false,
    completed_at: 1767225600,
};

describe('2026 summary', () => {
    it('keeps completion counts separate from reading in progress', () => {
        const data = recapSchema.parse({
            ...base,
            time: {
                anime_by_month: january(240),
                reading_by_month: { manga: january(30), novel: january(50) },
            },
            reading: {
                count: { manga: 8 },
                titles: [
                    {
                        title: { ...title, content_type: 'manga' },
                        chapters: 20,
                        volumes: 0,
                    },
                ],
            },
        });
        expect(completed(data)).toBe(4);
        expect(data.reading?.count.manga).toBe(8);
        expect(monthly(data)).toEqual(january(320));
    });
    it('accepts new cards, missing community scores and earlier unnamed pairs', () => {
        const scores = {
            points: [card, { ...card, community: null }, [6, 7.5]],
        };
        const data = recapSchema.parse({
            ...base,
            scores,
            title_of_year: { ...card, score: 7, tens: 0 },
        });
        expect(data.scores?.points[0]).toEqual(card);
        expect(scoreSource(card)).toBe('MAL');
        expect(scoreSource({ native: true })).toBe('Hikka');
        expect(scoreSource({ native: undefined })).toBe('Спільнота');
        expect(data.scores?.points[1].community).toBeNull();
        expect(data.scores?.points[2]).toMatchObject({
            user: 6,
            community: 7.5,
        });
        expect(data.scores?.points[2].title).toBeUndefined();
        expect(data.title_of_year?.tens).toBe(0);
    });
    it('uses the same signed gaps and vertical scale for the chart and the PNG', () => {
        const data = recapSchema.parse({
            ...base,
            scores: {
                points: [
                    [6, 4],
                    [2, null],
                    [9, 9],
                    [5, 7],
                ],
            },
        });
        const { sorted, low, offset } = scoreSeries(data.scores?.points ?? []);
        expect(sorted.map((p) => p.user)).toEqual([5, 9, 6]);
        expect(low).toBe(3);
        expect(offset(10)).toBe(0);
        expect(offset(low)).toBe(1);
        expect(offset(7)).toBeCloseTo(3 / 7);
    });
    it('isolates invalid optional blocks and skips unsupported digests', () => {
        const data = recapSchema.parse({
            ...base,
            activity: { days: [1] },
            scores: { points: [card] },
        });
        expect(data.activity).toBeUndefined();
        expect(data.scores?.points).toHaveLength(1);
        expect(sum(monthly(data))).toBe(0);
        expect(recapSchema.safeParse({ ...base, version: 1 }).success).toBe(
            false,
        );
    });
    it('uses Kyiv completion dates and Ukrainian plurals', () => {
        expect(day(Date.UTC(2025, 11, 31, 22, 5) / 1000)).toBe('1 січня');
        expect([1, 3, 11, 21].map(days)).toEqual([
            '1 день',
            '3 дні',
            '11 днів',
            '21 день',
        ]);
    });
});

describe('recap content', () => {
    it('rolls the calendar over at midnight in Kyiv, including summer time', () => {
        const at = (iso: string) => dayOfYear(Date.parse(iso) / 1000);
        expect(at('2025-12-31T22:00:00Z')).toBe(1);
        expect(at('2026-01-01T21:59:59Z')).toBe(1);
        expect(at('2026-01-01T22:00:00Z')).toBe(2);
        expect(at('2026-06-30T20:59:59Z')).toBe(181);
        expect(at('2026-06-30T21:00:00Z')).toBe(182);
        expect(at('2027-01-01T03:00:00Z')).toBe(365);
    });
    it('compares actual minutes month by month and keeps empty years on the axis', () => {
        const minutes = [0, 30, 0, 90];
        expect(monthFills(minutes, -1)).toEqual([0, 0, 0, 0]);
        expect(monthFills(minutes, 0.625)).toEqual([0, 1, 0, 0.5]);
        expect(monthFills(minutes, 1)).toEqual([0, 1, 0, 1]);
        expect([0, 45, 60, 95].map(duration)).toEqual([
            '0 хв',
            '45 хв',
            '1 год',
            '1 год 35 хв',
        ]);
        expect(yearBins([2026, 2024, 2026])).toEqual([
            { year: 2024, count: 1 },
            { year: 2025, count: 0 },
            { year: 2026, count: 2 },
        ]);
        expect(yearBins([])).toEqual([]);
    });
    it('highlights a unique peak or a five-year window when release years tie', () => {
        const period = (years: number[]) => releasePeriod(yearBins(years));
        expect(period([])).toBeUndefined();
        expect(period([1992, 1992, 2010, 2026])).toEqual({
            start: 1992,
            end: 1992,
            count: 2,
            peak: true,
        });
        expect(period([1988, 1992, 1988, 2025, 2025])).toEqual({
            start: 1988,
            end: 1992,
            count: 3,
            peak: false,
        });
        expect(period([2016, 2016, 2021, 2021])).toEqual({
            start: 2021,
            end: 2021,
            count: 2,
            peak: false,
        });
    });
    it('renders community excerpts and edits without spoilers or Markdown', () => {
        const data = recapSchema.parse({
            ...base,
            community: {
                comment: {
                    content: title,
                    text: '**Текст**&#x20;:spoiler[секрет]&#x20;',
                    votes: 4,
                    replies: 1,
                    created: 1,
                },
            },
            contrib: {
                edits: { total: 5, accepted: 4, pages: 3, translations: 1 },
                featured_edit: {
                    content: title,
                    field: 'description_ua',
                    before: '*До*',
                    after: '[Після](https://example.test)',
                },
            },
        });
        expect(data.community?.comment).toMatchObject({
            text: 'Текст [спойлер]',
            content: { content_type: 'anime' },
        });
        expect(data.contrib?.featured_edit).toMatchObject({
            before: 'До',
            after: 'Після',
        });
    });
});

describe('scroll timing', () => {
    it.each([568, 800, 844, 1080])(
        'finishes in view at a height of %i',
        (viewport) => {
            expect(revealProgress(viewport, 42, viewport)).toBe(0);
            const half = revealProgress(viewport - 42, 42, viewport);
            expect(half).toBeGreaterThan(0);
            expect(half).toBeLessThan(1);
            expect(revealProgress(0.89 * viewport - 42, 42, viewport)).toBe(1);
            expect(revealProgress(0.69 * viewport, 334, viewport)).toBe(1);
            for (const height of [50, 136, 190, 290, 593]) {
                expect(inlineProgress(viewport, height, viewport)).toBe(0);
                expect(
                    inlineProgress(0.94 * viewport, height, viewport),
                ).toBeGreaterThan(0);
                const visible = Math.max(
                    viewport * 0.57,
                    viewport * 0.87 - height,
                );
                expect(inlineProgress(visible, height, viewport)).toBe(1);
            }
            for (const distance of [1.1, 1.4, 1.7, 2.2, 2.5]) {
                const { start, length } = storyRange(
                    distance * viewport,
                    viewport,
                );
                expect(start).toBeLessThan(0);
                expect(start + length).toBeLessThan(
                    (distance - 0.3) * viewport,
                );
            }
        },
    );
});

describe('profile ornament', () => {
    const sample: Persona = {
        type: 'critic',
        suffix: 'maker',
        rarity: 0.12,
        badges: [],
        traits: [
            {
                key: 'maker',
                percentile: 0.79,
                value: 12,
                edits: 2,
                favourites: 10,
            },
            { key: 'critic', percentile: 0.94, value: 1.5 },
        ],
    };
    it.each([
        [1, 'топ 0,01%'],
        [0.9999, 'топ 0,01%'],
        [0.999, 'топ 0,1%'],
        [0.9975, 'топ 0,25%'],
        [0.99, 'топ 1%'],
        [0.93, 'топ 7%'],
        [0.6, 'топ 40%'],
        [0.59, '—'],
    ] as const)('formats percentile %s as %s', (percentile, label) => {
        expect(rankLabel(percentile)).toBe(label);
    });
    it('explains a top contributor’s rank at the same precision as the label', () => {
        expect(
            rankExplanation({ ...sample.traits[0], percentile: 1 }),
        ).toContain('Топ 0,01% означає, що приблизно у 99,99%');
    });
    it('uses the actual score direction and contribution details even on secondary types', () => {
        expect(traitName(sample, sample.type)).toBe('Щедрий критик');
        expect(traitName(sample, sample.suffix)).toBe('Куратор колекцій');
        expect(
            traitName(
                {
                    ...sample,
                    traits: [
                        { key: 'maker', edits: 12, value: 12, percentile: 1 },
                    ],
                },
                'maker',
            ),
        ).toBe('Майстер правок');
        expect(traitValue(sample.traits[1])).toBe('+1,5');
        expect(rarityLabel(0)).toBe('менш ніж 0,01%');
        expect(rarityLabel(0.0123)).toBe('1,23%');
    });
    it('sews a dimmer rising diagonal before crossing it from the top left', () => {
        const lines: number[][] = [];
        const ctx = {
            globalAlpha: 1,
            beginPath: vi.fn(),
            moveTo: vi.fn(),
            lineTo(x: number, y: number) {
                lines.push([x, y, this.globalAlpha]);
            },
            stroke: vi.fn(),
        };
        const draw = (fraction: number) =>
            stitch(
                ctx as unknown as CanvasRenderingContext2D,
                50,
                50,
                100,
                '#fff',
                fraction,
            );
        draw(0.25);
        expect(ctx.moveTo).toHaveBeenLastCalledWith(17, 83);
        expect(lines).toEqual([[50, 50, 0.62]]);
        lines.length = 0;
        draw(0.75);
        expect(ctx.moveTo).toHaveBeenLastCalledWith(17, 17);
        expect(lines).toEqual([
            [83, 17, 0.62],
            [50, 50, 1],
        ]);
    });
    it('keeps the centre clear and all seven shapes symmetric', () => {
        const keys = [
            'critic',
            'maker',
            'gems',
            'voice',
            'night',
            'marathon',
            'breadth',
        ] as const;
        for (const type of keys) {
            const { rings } = ornament({
                ...sample,
                type,
                traits: keys.map((key) => ({
                    key,
                    value: 1,
                    percentile: key === type ? 0.99 : 0.8,
                })),
            });
            expect(rings[0].row.key).toBe(type);
            for (const { cells, dots } of rings) {
                const xy = new Set(cells.map(({ x, y }) => `${x},${y}`));
                expect(xy.size).toBeGreaterThan(0);
                expect(cells.every(({ x, y }) => xy.has(`${-y},${x}`))).toBe(
                    true,
                );
                expect(
                    [...cells, ...dots].every(
                        ({ x, y }) => Math.max(Math.abs(x), Math.abs(y)) >= 2,
                    ),
                ).toBe(true);
            }
        }
    });
    it('does not show even the silhouette until scroll and reveals each layer in order', () => {
        const ctx = {
            translate: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            fill: vi.fn(),
            stroke: vi.fn(),
            arc: vi.fn(),
        };
        const model = ornament(sample);
        const render = (fraction: number) =>
            drawOrnament(
                ctx as unknown as CanvasRenderingContext2D,
                model,
                600,
                fraction,
            );
        render(0);
        expect(ctx.arc).not.toHaveBeenCalled();
        expect(ctx.stroke).not.toHaveBeenCalled();
        render(0.5);
        expect(ctx.stroke).toHaveBeenCalledTimes(
            2 * model.rings[0].cells.length,
        );
        ctx.stroke.mockClear();
        render(1);
        expect(ctx.stroke).toHaveBeenCalledTimes(
            2 * model.rings.flatMap((r) => r.cells).length,
        );
    });
});

describe('reading place', () => {
    it('stays on the same step of a chapter when the screen turns', () => {
        const halfway = chapterOffset(-1000, 2844, 844);
        expect(halfway).toBe(0.5);
        expect(chapterTop(halfway, 1390, 390)).toBe(-500);
    });
    it('keeps a chapter that has just come into view at the same height', () => {
        const below = chapterOffset(422, 2844, 844);
        expect(chapterTop(below, 1390, 390)).toBe(195);
    });
    it('stays inside chapters shorter than the screen', () => {
        expect(chapterTop(chapterOffset(-300, 600, 844), 600, 390)).toBe(-210);
        expect(chapterTop(0.5, 300, 390)).toBe(-0);
    });
});

describe('digest transport', () => {
    const username = 'reader';
    const path = { username, name: RECAP_NAME };
    const baseUrl = 'https://api.example.test';
    afterEach(() => vi.unstubAllGlobals());
    it('uses the SSR client and hydrates the browser key, then updates both visibility views', async () => {
        configureBrowserClient({ baseUrl });
        const apiClient = createRequestClient({
            baseUrl,
            internalBaseUrl: 'http://backend:8000',
        });
        const queryClient = new QueryClient({
            defaultOptions: { queries: { retry: false } },
        });
        const digest = {
            private: true,
            container: null,
            name: RECAP_NAME,
            created: 1,
            updated: 1,
            data: base,
        };
        const fetcher = vi.fn(async (request: Request) =>
            request.url.includes('/digests/')
                ? Response.json(digest)
                : new Response(null, { status: 404 }),
        );
        vi.stubGlobal('fetch', fetcher);
        const key = recapOptions(username).queryKey;
        expect(hashKey(recapOptions(username, apiClient).queryKey)).toEqual(
            hashKey(key),
        );
        await loadRecap({ apiClient, queryClient }, 'Reader');
        expect(fetcher.mock.calls.map(([req]) => req.url)).toContain(
            'http://backend:8000/digests/reader/year-summary-2026',
        );
        expect(queryClient.getQueryData(key)).toEqual(digest);
        await writeDigestPrivacy(queryClient, path, { private: false });
        expect(queryClient.getQueryData(key)).toEqual({
            ...digest,
            private: false,
        });
        expect(
            queryClient.getQueryData(getUserDigestPrivacyQueryKey({ path })),
        ).toEqual({ private: false });
    });
    it('keeps the new visibility when an older request lands later, and moves the ring everywhere', async () => {
        configureBrowserClient({ baseUrl });
        const queryClient = new QueryClient();
        const { queryKey } = recapOptions(username);
        const feedKey = [{ _id: 'getFeed', baseUrl }];
        const feed = (flags: string[]) => ({
            pages: [
                {
                    list: [
                        { author: { username: 'Reader', flags } },
                        { author: { username: 'Other', flags: [RECAP_NAME] } },
                    ],
                },
            ],
        });
        queryClient.setQueryData(queryKey, { private: false } as never);
        queryClient.setQueryData(feedKey, feed(['admin', RECAP_NAME]));
        let land = () => {};
        const stale = queryClient
            .fetchQuery({
                queryKey: queryKey as readonly unknown[],
                queryFn: () =>
                    new Promise((resolve) => {
                        land = () => resolve({ private: false });
                    }),
            })
            .catch(() => undefined);

        await writeDigestPrivacy(queryClient, path, { private: true });
        land();
        await stale;

        expect(queryClient.getQueryData(queryKey)).toEqual({ private: true });
        expect(queryClient.getQueryData(feedKey)).toEqual(feed(['admin']));
        await writeDigestPrivacy(queryClient, path, { private: false });
        expect(queryClient.getQueryData(feedKey)).toEqual(
            feed(['admin', RECAP_NAME]),
        );
    });
    it('closes a recap that became private but keeps it through other failures', () => {
        const status = (code: number) => new HikkaApiError('', code, '');
        expect(isRecapUnavailable(status(404), true)).toBe(true);
        expect(isRecapUnavailable(status(503), true)).toBe(false);
        expect(isRecapUnavailable(status(503), false)).toBe(true);
        expect(isRecapUnavailable(null, true)).toBe(false);
    });
    it('does not cache a failed visibility check as an absent recap', async () => {
        configureBrowserClient({ baseUrl });
        const queryClient = new QueryClient({
            defaultOptions: { queries: { retry: false } },
        });
        const options = recapPrivacyOptions(username);
        vi.stubGlobal('fetch', async () =>
            Response.json({ message: 'Unavailable' }, { status: 503 }),
        );
        await expect(queryClient.fetchQuery(options)).rejects.toMatchObject({
            status: 503,
        });
        expect(queryClient.getQueryData(options.queryKey)).toBeUndefined();
    });
    it('rejects a private or missing digest without exposing its contents', async () => {
        const apiClient = createRequestClient({ baseUrl });
        const queryClient = new QueryClient({
            defaultOptions: { queries: { retry: false } },
        });
        vi.stubGlobal('fetch', async () =>
            Response.json({ message: 'not found' }, { status: 404 }),
        );
        await expect(
            loadRecap({ apiClient, queryClient }, username),
        ).rejects.toMatchObject({ isNotFound: true });
    });
    it('only accepts public catalogue poster paths for export', async () => {
        const fetcher = vi.fn(
            async () =>
                new Response('image', {
                    headers: { 'Content-Type': 'image/jpeg' },
                }),
        );
        vi.stubGlobal('fetch', fetcher);
        const poster = (input: string) =>
            recapPoster({
                request: new Request(
                    'https://example.test/api/recap-poster?path=' +
                        encodeURIComponent(input),
                ),
            });
        expect((await poster('/uploads/file.jpg')).status).toBe(404);
        expect(fetcher).not.toHaveBeenCalled();
        expect((await poster('/content/anime/title/poster.jpg')).status).toBe(
            200,
        );
        expect(fetcher).toHaveBeenCalledWith(
            expect.stringContaining(
                'https://cdn.hikka.io/content/anime/title/poster.jpg',
            ),
            expect.objectContaining({ redirect: 'error' }),
        );
    });
});
