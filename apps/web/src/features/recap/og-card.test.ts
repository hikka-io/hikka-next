import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createRequestClient } from '@hikka/api';
import { RECAP_NAME } from '@hikka/core';

import { Route as ImageRoute } from '../../routes/api/og/recap';
import { Route as PageRoute } from '../../routes/recap/2026/$username';
import { loadRecap, publicRecapPreview } from './queries';

const digest = {
    name: RECAP_NAME,
    private: false,
    created: 1,
    updated: 42,
    container: null,
    data: {
        version: 2,
        status: { anime: { completed: 3 }, manga: { completed: 1 } },
        activity: { active_days: 21 },
        time: {
            anime_by_month: [90, ...Array(11).fill(0)],
            reading_by_month: { manga: [30, ...Array(11).fill(0)] },
        },
    },
};
const url = 'https://site.example.test/api/og/recap?username=Reader&v=42';
const head = PageRoute.options.head as (ctx: {
    params: { username: string };
    loaderData: Awaited<ReturnType<typeof loadRecap>>;
}) => { meta: Record<string, string>[] };
const handlers = ImageRoute.options.server?.handlers as {
    GET: (ctx: { request: Request }) => Promise<Response>;
};
const image = (src = url) =>
    handlers.GET({
        request: new Request(src, {
            headers: { cookie: 'token=owner', auth: 'owner' },
        }),
    });

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe('recap link previews', () => {
    it('uses the public cover stats and a versioned image on both social cards', async () => {
        vi.stubEnv('VITE_SITE_URL', 'https://site.example.test');
        vi.stubGlobal('fetch', async (request: Request) =>
            request.url.includes('/digests/')
                ? Response.json(digest)
                : new Response(null, { status: 404 }),
        );
        const context = {
            queryClient: new QueryClient(),
            apiClient: createRequestClient(),
        };
        const { meta } = head({
            params: { username: 'Reader' },
            loaderData: await loadRecap(context, 'Reader'),
        });
        expect(meta).toContainEqual({ name: 'robots', content: 'noindex' });
        expect(meta).toContainEqual({
            property: 'og:title',
            content: 'Підсумки 2026 · @Reader — Hikka',
        });
        expect(meta).toContainEqual({
            property: 'og:url',
            content: 'https://hikka.io/recap/2026/Reader',
        });
        expect(meta).toContainEqual({
            property: 'og:description',
            content: 'Рік, вишитий хрестиком. 21 день · 4 тайтли · 2 години.',
        });
        expect(meta).toContainEqual({ property: 'og:image', content: url });
        expect(meta).toContainEqual({
            property: 'og:image:type',
            content: 'image/png',
        });
        expect(meta).toContainEqual({
            property: 'og:image:width',
            content: '1200',
        });
        expect(meta).toContainEqual({
            property: 'og:image:height',
            content: '630',
        });
        const alt =
            'Вишитий хрестиком 2026 рік на Hikka. @Reader — 21 день · 4 тайтли · 2 години.';
        expect(meta).toContainEqual({ property: 'og:image:alt', content: alt });
        expect(meta).toContainEqual({
            name: 'twitter:image:alt',
            content: alt,
        });
        expect(meta).toContainEqual({ name: 'twitter:image', content: url });
        expect(meta).toContainEqual({
            name: 'twitter:card',
            content: 'summary_large_image',
        });
    });

    it('renders a PNG as a guest, then refuses the same URL once hidden', async () => {
        const fetcher = vi.fn(async (_request: Request) =>
            Response.json(digest),
        );
        vi.stubGlobal('fetch', fetcher);
        const response = await image();
        expect(response.status).toBe(200);
        expect(response.headers.get('cache-control')).toContain('no-store');
        expect(response.headers.get('content-type')).toBe('image/png');
        const png = new DataView(await response.arrayBuffer());
        expect(png.getUint32(0)).toBe(0x89504e47);
        expect([png.getUint32(16), png.getUint32(20)]).toEqual([1200, 630]);
        expect(fetcher).toHaveBeenCalledOnce();
        const [request] = fetcher.mock.calls[0];
        expect(new URL(request.url).pathname).toBe(
            `/digests/reader/${RECAP_NAME}`,
        );
        expect(request.headers.has('auth')).toBe(false);
        expect(request.headers.has('cookie')).toBe(false);

        fetcher.mockResolvedValueOnce(
            Response.json({ ...digest, private: true }),
        );
        expect((await image()).status).toBe(404);
    });

    it('shares the artwork without reusing another handle or stale stats', async () => {
        const fetcher = vi.fn(async () => Response.json(digest));
        vi.stubGlobal('fetch', fetcher);
        const render = async (src: string) => {
            const response = await image(src);
            expect(response.status).toBe(200);
            return Buffer.from(await response.arrayBuffer());
        };
        const [first, other] = await Promise.all([
            render(url),
            render(url.replace('Reader', 'Watcher')),
        ]);
        expect(first.equals(other)).toBe(false);

        fetcher.mockResolvedValueOnce(
            Response.json({ ...digest, data: { version: 2, status: {} } }),
        );
        expect(first.equals(await render(url))).toBe(false);
        expect(fetcher).toHaveBeenCalledTimes(3);
    });

    it.each([
        { ...digest, private: true },
        { ...digest, data: { version: 1 } },
    ])(
        'omits social metadata for hidden or unreadable data',
        async (hidden) => {
            const { meta } = head({
                params: { username: 'Reader' },
                loaderData: await publicRecapPreview(hidden),
            });
            expect(meta).toEqual([
                { title: 'Підсумки 2026 · @Reader — Hikka' },
                { name: 'robots', content: 'noindex' },
            ]);
        },
    );

    it('rejects invalid handles before requesting any digest', async () => {
        const fetcher = vi.fn();
        vi.stubGlobal('fetch', fetcher);
        expect((await image('https://hikka.io/api/og/recap')).status).toBe(400);
        expect((await image(url.replace('Reader', '..%2FReader'))).status).toBe(
            400,
        );
        expect(fetcher).not.toHaveBeenCalled();
    });

    it.each([
        [403, 404],
        [404, 404],
        [503, 502],
    ])(
        'does not cache or expose upstream error %i',
        async (status, expected) => {
            vi.stubGlobal('fetch', async () =>
                Response.json({ message: 'unavailable' }, { status }),
            );
            const response = await image();
            expect(response.status).toBe(expected);
            expect(response.headers.get('cache-control')).toContain('no-store');
            expect(response.body).toBeNull();
        },
    );
});
