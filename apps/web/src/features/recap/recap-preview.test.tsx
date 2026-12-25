import { act, type ReactNode } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';

import {
    dehydrate,
    hydrate,
    QueryClient,
    QueryClientProvider,
} from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { configureBrowserClient } from '@hikka/api';
import { RECAP_NAME } from '@hikka/core';

import { QUERY_CLIENT_DEFAULTS } from '@/utils/api/query-defaults';

import { drawCard } from './cards';
import { recapOptions, recapPrivacyOptions } from './queries';
import RecapPreview from './recap-preview';

const session = vi.hoisted(() => ({
    user: undefined as { username: string; reference: string } | undefined,
}));
vi.mock('@/services/hooks/use-back-close', () => ({ useBackClose: () => {} }));
vi.mock('@/services/session', () => ({
    useSession: () => session,
    useSessionUI: () => ({ preferences: { title_language: 'title_ua' } }),
}));
vi.mock('./cards', () => ({ drawCard: vi.fn(async () => {}) }));
vi.mock('@/utils/navigation', () => ({
    Link: ({ to, children }: { to: string; children: ReactNode }) => (
        <a href={to}>{children}</a>
    ),
}));

const username = 'Reader';
const owner = { username: 'reader', reference: 'reader-id' };
const other = { username: 'other', reference: 'other-id' };
const api = 'https://api.example.test';

beforeEach(() => {
    configureBrowserClient({ baseUrl: api });
    session.user = undefined;
});

function render(placement: 'home' | 'profile', hidden?: boolean) {
    const client = new QueryClient();
    if (hidden !== undefined) {
        client.setQueryData(recapPrivacyOptions(username).queryKey, {
            private: hidden,
        });
    }
    const html = renderToStaticMarkup(
        <QueryClientProvider client={client}>
            <RecapPreview username={username} placement={placement} />
        </QueryClientProvider>,
    );
    // Neither the home page nor the initial profile render needs the story payload.
    expect(
        client.getQueryData(recapOptions(username).queryKey),
    ).toBeUndefined();
    client.clear();
    return html;
}

describe('recap visibility', () => {
    it('keeps the banner personal even if a public profile is cached', () => {
        expect(render('home', false)).toBe('');
        session.user = other;
        expect(render('home', false)).toBe('');
        session.user = owner;
        expect(render('home', false)).toContain('href="/recap/2026/Reader"');
    });

    it('shows a private link on both pages only to the owner', () => {
        expect(render('profile', true)).toBe('');
        session.user = other;
        expect(render('profile', true)).toBe('');
        session.user = owner;
        for (const placement of ['home', 'profile'] as const) {
            const html = render(placement, true);
            expect(html).toContain('Лише для тебе');
            expect(html).toContain('href="/recap/2026/Reader"');
            expect(html).not.toContain('canvas');
        }
    });

    it('hides both links without confirmed availability', () => {
        session.user = owner;
        expect(render('profile')).toBe('');
        expect(render('home')).toBe('');
    });

    it('links public profiles for signed-out visitors', () => {
        const html = render('profile', false);
        expect(html).toContain('href="/recap/2026/Reader"');
        expect(html).toContain('Відкрити картки підсумків');
        expect(html).not.toContain('<canvas');
    });
});

describe('profile recap cards', () => {
    const digest = {
        name: RECAP_NAME,
        private: false,
        container: null,
        created: 1,
        updated: 1797804000,
        data: {
            version: 2,
            status: { anime: { completed: 5 } },
            activity: { days: Array(365).fill(0) },
            scores: { compared: 1, points: [[7, 6]] },
        },
    };
    let client: QueryClient;
    let root: Root;
    let host: HTMLElement;
    const fetcher = vi.fn(async (_request: Request) => Response.json(digest));
    const trigger = () =>
        host.querySelector<HTMLButtonElement>('[data-slot="dialog-trigger"]');
    const card = () =>
        document.querySelector<HTMLCanvasElement>(
            '[role="dialog"] [data-active="true"] canvas',
        )?.dataset.card;
    const pager = () =>
        document.querySelector('[role="dialog"] [aria-live="polite"]')
            ?.textContent;
    const nextCard = () =>
        act(async () => {
            document.querySelector('[role="dialog"]')?.dispatchEvent(
                new KeyboardEvent('keydown', {
                    key: 'ArrowRight',
                    bubbles: true,
                }),
            );
        });
    const show = async () => {
        await act(async () =>
            root.render(
                <QueryClientProvider client={client}>
                    <RecapPreview username={username} placement="profile" />
                </QueryClientProvider>,
            ),
        );
        await act(async () => vi.dynamicImportSettled());
    };

    beforeEach(() => {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        vi.stubGlobal('matchMedia', () => ({
            matches: true,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        }));
        vi.stubGlobal('fetch', fetcher.mockClear());
        host = document.createElement('div');
        document.body.append(host);
        root = createRoot(host);
        client = new QueryClient({
            defaultOptions: { queries: QUERY_CLIENT_DEFAULTS },
        });
        client.setQueryData(recapPrivacyOptions(username).queryKey, {
            private: false,
        });
    });

    afterEach(async () => {
        await act(async () => root.unmount());
        host.remove();
        client.clear();
        localStorage.clear();
        vi.unstubAllGlobals();
    });

    it('reuses a missing recap across server prefetch, home and profile', async () => {
        session.user = owner;
        const missing = vi.fn(async () =>
            Response.json(
                { message: 'Not found', code: 'digests:not-found' },
                { status: 404 },
            ),
        );
        vi.stubGlobal('fetch', missing);
        const options = recapPrivacyOptions(username);
        client.removeQueries({ queryKey: options.queryKey });
        const server = new QueryClient({
            defaultOptions: { queries: QUERY_CLIENT_DEFAULTS },
        });
        await server.prefetchQuery(options);
        hydrate(client, dehydrate(server));
        server.clear();
        for (const placement of ['home', 'profile'] as const) {
            await act(async () =>
                root.render(
                    <QueryClientProvider client={client}>
                        <RecapPreview
                            key={placement}
                            username={username}
                            placement={placement}
                        />
                    </QueryClientProvider>,
                ),
            );
            expect(host.textContent).toBe('');
        }
        expect(missing).toHaveBeenCalledTimes(1);
        expect(client.getQueryData(options.queryKey)).toBeNull();
    });

    it('keeps the public profile layout stable while restoring the owner’s read status', async () => {
        session.user = owner;
        localStorage.setItem(
            `hikka:${RECAP_NAME}:seen:${owner.reference}`,
            '1',
        );
        const tree = (
            <QueryClientProvider client={client}>
                <RecapPreview username={username} placement="profile" />
            </QueryClientProvider>
        );
        await act(async () => root.unmount());
        host.innerHTML = renderToString(tree);
        const banner = host.querySelector('#profile-recap');
        expect(trigger()).toBeNull();
        await act(async () => {
            root = hydrateRoot(host, tree);
        });
        expect(trigger()).toBeTruthy();
        expect(host.querySelector('#profile-recap')).toBe(banner);
        expect(banner).toBeTruthy();
        expect(fetcher).not.toHaveBeenCalled();
    });

    it('keeps a card-shaped placeholder while waiting for the digest', async () => {
        let respond!: (response: Response) => void;
        fetcher.mockImplementationOnce(
            () =>
                new Promise<Response>((resolve) => {
                    respond = resolve;
                }),
        );
        await show();
        await act(async () => trigger()?.click());
        await act(async () => vi.dynamicImportSettled());
        const loading = () =>
            document.querySelector(
                '[role="dialog"] [role="status"] .recap-card-skeleton',
            );
        expect(loading()).toBeTruthy();
        expect(card()).toBeUndefined();
        await nextCard();
        await act(async () => {
            respond(Response.json(digest));
            await vi.waitFor(() =>
                expect(
                    client.getQueryData(recapOptions(username).queryKey),
                ).toEqual(digest),
            );
        });
        expect(loading()).toBeNull();
        expect(card()).toBe('summary');
        expect(pager()).toContain('1 з 3');
        expect(fetcher).toHaveBeenCalledTimes(1);
    });

    it('keeps only the selected card and its neighbors while wrapping with buttons and swipes', async () => {
        client.setQueryData(recapOptions(username).queryKey, {
            ...digest,
            data: {
                ...digest.data,
                community: {
                    follows: { new: 3, mutual: 1 },
                    comment: { text: 'Тест', created: 1, votes: 9, replies: 2 },
                },
            },
        });
        const visibleCards = () =>
            Array.from(
                document.querySelectorAll<HTMLCanvasElement>(
                    '[role="dialog"] canvas',
                ),
                (node) => node.dataset.card,
            );
        await show();
        await act(async () => trigger()?.click());
        await act(async () => vi.dynamicImportSettled());
        expect(visibleCards()).toEqual(['summary', 'year', 'scores']);
        await act(async () =>
            document
                .querySelector<HTMLButtonElement>(
                    'button[aria-label="Попередня картка"]',
                )
                ?.click(),
        );
        expect(card()).toBe('scores');
        expect(pager()).toContain('Оцінки');
        expect(pager()).toContain('4 з 4');
        expect(visibleCards()).toEqual(['summary', 'comment', 'scores']);
        const active = document.querySelector(
            '[role="dialog"] [data-active="true"] canvas',
        );
        await act(async () => {
            active?.dispatchEvent(
                Object.assign(new Event('touchstart', { bubbles: true }), {
                    touches: [{ clientX: 240, clientY: 180 }],
                }),
            );
            active?.dispatchEvent(
                Object.assign(new Event('touchend', { bubbles: true }), {
                    changedTouches: [{ clientX: 90, clientY: 175 }],
                }),
            );
        });
        expect(card()).toBe('summary');
        expect(pager()).toContain('Підсумок');
        expect(pager()).toContain('1 з 4');
        expect(visibleCards()).toEqual(['summary', 'year', 'scores']);
        expect(fetcher).not.toHaveBeenCalled();
    });

    it('omits pagination when only a summary is available', async () => {
        vi.mocked(drawCard).mockClear();
        const frame = () =>
            new Promise<void>((resolve) =>
                requestAnimationFrame(() => resolve()),
            );
        client.setQueryData(recapOptions(username).queryKey, {
            ...digest,
            data: { version: 2, status: {} },
        });
        await show();
        await act(async () => trigger()?.click());
        await act(async () => vi.dynamicImportSettled());
        expect(card()).toBe('summary');
        expect(pager()).toBe('Підсумок');
        await act(frame);
        expect(drawCard).toHaveBeenCalledTimes(1);
        await nextCard();
        await act(frame);
        expect(drawCard).toHaveBeenCalledTimes(1);
        expect(
            document.querySelectorAll('[role="dialog"] canvas'),
        ).toHaveLength(1);
        expect(
            document.querySelector('[aria-label="Попередня картка"]'),
        ).toBeNull();
        expect(
            document.querySelector('[aria-label="Наступна картка"]'),
        ).toBeNull();
    });

    it('makes one read on demand, reuses it for navigation and restores focus on close', async () => {
        await show();
        expect(trigger()).toBeTruthy();
        expect(host.querySelector('canvas')).toBeNull();
        expect(fetcher).not.toHaveBeenCalled();
        await act(async () => trigger()?.click());
        await act(async () => vi.dynamicImportSettled());
        await vi.waitFor(() => expect(card()).toBe('summary'));
        expect(fetcher).toHaveBeenCalledTimes(1);
        const request = fetcher.mock.calls[0][0];
        expect(request.method).toBe('GET');
        expect(request.url).toBe(
            `${api}/digests/${username.toLowerCase()}/${RECAP_NAME}`,
        );
        expect(host.textContent).not.toContain('5 тайтлів');
        expect(host.querySelector('canvas')).toBeNull();
        expect(
            document.querySelectorAll('[role="dialog"] canvas'),
        ).toHaveLength(3);
        await nextCard();
        expect(card()).toBe('year');
        await act(async () =>
            document
                .querySelector<HTMLButtonElement>('[data-slot="dialog-close"]')
                ?.click(),
        );
        await vi.waitFor(() => expect(document.activeElement).toBe(trigger()));
        expect(host.querySelector('canvas')).toBeNull();
        expect(host.textContent).not.toContain('5 тайтлів');
        await act(async () => trigger()?.click());
        expect(card()).toBe('summary');
        expect(fetcher).toHaveBeenCalledTimes(1);
    });

    it('requires the owner to reach the last chapter before reusing public cards', async () => {
        session.user = owner;
        client.setQueryData(recapOptions(username).queryKey, digest);
        await show();
        expect(host.textContent).toContain('Твої підсумки');
        expect(trigger()).toBeNull();
        localStorage.setItem(
            `hikka:${RECAP_NAME}:seen:${other.reference}`,
            '1',
        );
        await show();
        expect(trigger()).toBeNull();
        localStorage.setItem(
            `hikka:${RECAP_NAME}:seen:${owner.reference}`,
            '1',
        );
        await show();
        expect(trigger()).toBeTruthy();
        expect(host.querySelector('canvas')).toBeNull();

        expect(host.textContent).not.toContain('5 тайтлів');
        await act(async () => trigger()?.click());
        await act(async () => vi.dynamicImportSettled());
        expect(card()).toBe('summary');
        expect(fetcher).not.toHaveBeenCalled();
    });

    it('keeps a private recap hidden after the owner has read it', async () => {
        session.user = owner;

        localStorage.setItem(
            `hikka:${RECAP_NAME}:seen:${owner.reference}`,
            '1',
        );
        client.setQueryData(recapPrivacyOptions(username).queryKey, {
            private: true,
        });
        client.setQueryData(recapOptions(username).queryKey, digest);
        await show();
        expect(host.textContent).toContain('Лише для тебе');
        expect(trigger()).toBeNull();
        session.user = other;
        await show();
        expect(host.textContent).toBe('');
        expect(fetcher).not.toHaveBeenCalled();
    });

    it('ignores a stale public flag when the cached digest itself is private', async () => {
        client.setQueryData(recapOptions(username).queryKey, {
            ...digest,
            private: true,
        });
        await show();
        expect(host.textContent).toBe('');
        expect(fetcher).not.toHaveBeenCalled();
    });
});
