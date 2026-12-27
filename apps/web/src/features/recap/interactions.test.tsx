import { act, type ComponentProps, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    configureBrowserClient,
    getDigestPrivacyQueryKey,
    userProfileOptions,
} from '@hikka/api';
import { RECAP_NAME } from '@hikka/core';

import { ReviewStatsCard } from '@/features/comments';
import * as animeThemes from '@/utils/api/anime-themes';
import { QUERY_CLIENT_DEFAULTS } from '@/utils/api/query-defaults';

import { Calendar, Hours, Rhythm } from './activity';
import { Community, Contribution } from './community';
import Gems from './gems';
import { Franchises, Taste, Together } from './interests';
import Opening from './opening';
import PersonaChapter from './persona';
import { recapOptions, recapPrivacyOptions } from './queries';
import RecapPage from './recap-page';
import { Scores } from './scores';
import Share from './share';
import { recapSchema } from './types';
import Winner from './winner';

const viewer = vi.hoisted(() => ({
    user: undefined as { username: string; reference: string } | undefined,
}));
vi.mock('@/services/session', () => ({
    useSession: () => viewer,
    useSessionUI: () => ({ preferences: { title_language: 'title_ua' } }),
    useTitle: (item: { title_ua: string }) => item.title_ua,
}));

vi.mock('@/components/ui/sonner', () => ({ Toaster: () => null }));

vi.mock('@/components/content-card/tooltips', () => ({
    MediaTooltip: ({ children }: { children: ReactNode }) => children,
    UserTooltip: ({ children }: { children: ReactNode }) => children,
}));

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('@/utils/navigation', () => ({
    Link: ({ to, ...props }: ComponentProps<'a'> & { to: string }) => (
        <a href={to} {...props} />
    ),
    useRouter: () => ({ replace }),
}));

let host: HTMLElement;
let root: Root;
let client: QueryClient;
const api = 'https://api.example.test';
const username = 'reader';
const title = {
    content_type: 'anime' as const,
    title_ua: 'Рідкісна знахідка',
    slug: 'rare',
};
const rare = { title, list_count: 1, score: 9 };
const data = recapSchema.parse({
    version: 2,
    status: { anime: { completed: 2 } },
    activity: { days: Array(365).fill(0) },
});
const share = { username, data, updated: 1797804000 };

beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('matchMedia', () => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
    }));
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );
    configureBrowserClient({ baseUrl: api });
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
    client = new QueryClient({
        defaultOptions: { queries: QUERY_CLIENT_DEFAULTS },
    });
});

afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    client.clear();
    viewer.user = undefined;
    localStorage.clear();
    vi.unstubAllGlobals();
});

function mount(node: ReactNode) {
    return act(async () =>
        root.render(
            <QueryClientProvider client={client}>{node}</QueryClientProvider>,
        ),
    );
}

describe('activity calendar', () => {
    it('draws partial stitches in both directions and skips empty days', async () => {
        const values = [1, 0, 3, ...Array(362).fill(0)];
        const scrub = async (through: number) => {
            await mount(<Calendar values={values} through={through} />);
            return Array.from(
                host.querySelectorAll<HTMLElement>('[data-day]'),
                (cell) => Number(cell.style.getPropertyValue('--shown')),
            );
        };
        expect(await scrub(0)).toEqual([0, 0]);
        expect(await scrub(2.25)).toEqual([1, 0.25]);
        expect(
            host.querySelector('[data-day="0"]')?.getAttribute('data-hint'),
        ).toBe('1 січня, 1 зміна у списках');
        expect(
            host.querySelector('[data-day="2"]')?.getAttribute('data-hint'),
        ).toBe('3 січня, 3 зміни у списках');
        expect(await scrub(365)).toEqual([1, 1]);
        expect(await scrub(0.75)).toEqual([0.75, 0]);
    });
});

describe('watch time', () => {
    it('distinguishes short sessions from empty months and supports arrow keys', async () => {
        const watchTime = (february: number) =>
            recapSchema.parse({
                ...data,
                time: { anime_by_month: [21, february, ...Array(10).fill(0)] },
            });
        await mount(<Hours data={watchTime(0)} />);
        expect(host.querySelector('.hr-q')?.textContent).toMatch(/^Якщо /);
        expect(host.querySelector('figcaption')?.textContent).toContain(
            'Хвилини за місяцями',
        );
        expect(host.querySelector('li b .sr-only')?.textContent).toBe('21');
        await mount(<Hours data={watchTime(100)} />);
        expect(host.querySelector('figcaption')?.textContent).toContain(
            'Години за місяцями',
        );
        const labels = Array.from(
            host.querySelectorAll('figure b'),
            (el) => el.textContent,
        );
        expect(labels.slice(0, 3)).toEqual(['<1', '2', '0']);
        const months =
            host.querySelectorAll<HTMLButtonElement>('figure button');
        expect(months[0].getAttribute('aria-label')).toContain('21 хв');
        await act(async () => {
            months[0].focus();
            months[0].dispatchEvent(
                new KeyboardEvent('keydown', {
                    key: 'ArrowRight',
                    bubbles: true,
                }),
            );
        });
        expect(document.activeElement).toBe(months[1]);
        expect(months[1].getAttribute('aria-label')).toContain('1 год 40 хв');
    });
});

describe('rhythm', () => {
    it('counts crosses against the busiest hour, not the busiest weekday cell', async () => {
        const heatmap = Array.from({ length: 7 }, (_, weekday) =>
            Array.from({ length: 24 }, (_, hour) => {
                if (hour === 12) return 10;
                if (hour === 16 && weekday === 6) return 35;
                return hour === 3 && weekday === 2 ? 1 : 0;
            }),
        );
        await mount(<Rhythm heatmap={heatmap} night={0.01} />);
        const rays = Array.from(host.querySelectorAll('.ray'));
        const crosses = rays.map(
            (ray) => ray.querySelectorAll('g[stroke]').length,
        );

        expect(rays).toHaveLength(24);
        expect([crosses[3], crosses[12], crosses[16], crosses[0]]).toEqual([
            1, 9, 5, 0,
        ]);
        expect(rays.map((ray) => ray.hasAttribute('data-peak'))).toEqual(
            rays.map((_, hour) => hour === 12),
        );
        expect(host.querySelector('.rt-c')?.textContent).toBe('12:00Пік, 66%');
        expect(host.querySelector('.rt-l b')?.textContent).toBe('12:00, 66%');
        expect(rays[16].getAttribute('data-hint')).toBe(
            '16:00, 35 змін. Найактивніший день: неділя',
        );
        expect(rays[0].getAttribute('data-hint')).toBe('00:00, 0 змін');

        const tap = (target: Element) =>
            act(async () => {
                for (const type of ['pointerdown', 'pointerup', 'click'])
                    target.dispatchEvent(
                        new PointerEvent(type, {
                            bubbles: true,
                            pointerType: 'touch',
                        }),
                    );
            });
        const shown = () =>
            document.querySelector('[role="tooltip"]')?.textContent;
        await tap(rays[16]);
        expect(shown()).toContain('16:00');
        await tap(rays[3]);
        expect(shown()).toContain('03:00');
        await act(async () =>
            document.body.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
            ),
        );
        await vi.waitFor(() => expect(shown()).toBeFalsy());
    });
});

describe('numbers that count up on scroll', () => {
    it('tells assistive technology the result from the start', async ({
        onTestFinished,
    }) => {
        const rects = vi
            .spyOn(Element.prototype, 'getBoundingClientRect')
            .mockReturnValue(new DOMRect(0, 5000, 300, 200));
        onTestFinished(() => rects.mockRestore());
        vi.stubGlobal('matchMedia', () => ({
            matches: false,
            addEventListener() {},
            removeEventListener() {},
        }));
        const watched = recapSchema.parse({
            ...data,
            time: { anime_by_month: Array(12).fill(600), episodes: 300 },
        });
        await mount(<Hours data={watched} />);
        const read = (selector: string) =>
            Array.from(host.querySelectorAll(selector), (el) => el.textContent);

        expect(read('li b [aria-hidden]')).toEqual(['0', '0']);
        expect(read('li b .sr-only')).toEqual(['120', '300']);
        expect(read('.hr-clock .sr-only')).toEqual(['6 січня, 00:00']);
    });
});

describe('genres and franchises', () => {
    const taste = {
        genres: [
            { slug: 'comedy', name_ua: 'Комедія', count: 5, share: 0.556 },
        ],
        sources: {},
        studios: [],
        years: [],
    };

    it('keeps the multiplier example in the column hint and hides unavailable comparisons', async () => {
        const hikka = {
            users: 10,
            list_users: 10,
            titles_median: 3,
            top: [],
            genres: { comedy: 0.28 },
            sources: {},
        };
        await mount(<Taste taste={taste} hikka={hikka} />);
        expect(host.querySelector('.lead')?.textContent).toContain(
            'біла риска',
        );
        expect(host.querySelector('.lead')?.textContent).not.toContain('2×');
        expect(host.querySelector('.gr.top .xr')?.textContent).toBe('2×');
        const hint = host.querySelector<HTMLButtonElement>('.gr-h button');
        if (!hint) throw new Error('Missing genre comparison hint');
        await act(async () => hint.click());
        const popup = document.getElementById(
            hint.getAttribute('aria-describedby') ?? '',
        );
        expect(popup?.textContent).toContain('вдвічі частіше, ніж на Hikka');
        await mount(<Taste taste={taste} hikka={{ ...hikka, genres: {} }} />);
        expect(host.textContent).not.toContain('Hikka');
        expect(host.querySelector('.gr-h button')).toBeNull();
        expect(host.querySelector('.gr.top .me')?.textContent).toBe('55,6%');
    });

    it('highlights the release period without losing older anime or undated counts', async () => {
        const years = [2002, 2006, 2019, 2022, 2022, 2023, 2025, 2026, 2026];
        await mount(
            <Taste
                taste={{ ...taste, years, oldest: { ...title, year: 2002 } }}
                hikka={undefined}
                completedAnime={10}
            />,
        );
        expect(host.querySelector('.age-h')?.textContent).toBe(
            '6 із 9 аніме вийшли у 2022–2026 роках',
        );
        expect(host.querySelector('.age .lead')?.textContent).toContain('2002');
        expect(
            host.querySelectorAll('.age .stitch-columns button'),
        ).toHaveLength(25);
        expect(host.querySelectorAll('.age .stitch')).toHaveLength(9);
        expect(host.querySelector('.age figcaption')?.textContent).toContain(
            '1 аніме без року виходу',
        );
        await mount(
            <Taste taste={{ ...taste, years: [2002] }} hikka={undefined} />,
        );
        expect(host.querySelector('.age-h')?.textContent).toBe(
            '1 аніме вийшло у 2002 році',
        );
    });

    it('uses the same year and count as the tallest release column', async () => {
        const years = [1986, 2016, 2023, 2025, 2026, 2026, 2026];
        await mount(<Taste taste={{ ...taste, years }} hikka={undefined} />);
        expect(host.querySelector('.age-h b')?.textContent).toBe('2026');
        expect(host.querySelector('.age-h strong')?.textContent).toBe('3 із 7');
        expect(
            host
                .querySelector('.age button:last-child')
                ?.getAttribute('aria-label'),
        ).toBe('2026, 3 тайтли');
    });

    it('shows the selected franchise title, year and score on focus', async () => {
        await mount(
            <Franchises
                data={{
                    total: 1,
                    new: 1,
                    largest: { name: title, done: 1, parts: 1 },
                    list: [
                        {
                            name: title,
                            done: 1,
                            total: 1,
                            parts: [
                                { title, state: 'n', year: 2025, score: 9 },
                            ],
                        },
                    ],
                }}
            />,
        );
        const part = host.querySelector<HTMLButtonElement>('.fr-s button');
        if (!part) throw new Error('Missing franchise part');
        await act(async () => part.focus());
        const preview = host.querySelector('.part-info .title-preview');
        expect(preview?.querySelector('h3 a')?.getAttribute('href')).toBe(
            '/anime/rare',
        );
        expect(preview?.querySelector('h3')?.textContent).toBe(title.title_ua);
        expect(preview?.textContent).toContain('цього року');
        expect(preview?.textContent).toContain('2025');
        expect(preview?.textContent).toContain('9 з 10');
    });

    it('counts titles in the largest franchise', async () => {
        await mount(
            <Franchises
                data={{
                    total: 1,
                    new: 1,
                    list: [],
                    largest: { name: title, done: 4, parts: 11 },
                }}
            />,
        );
        expect(host.querySelector('.lead')?.textContent).toBe(
            'Найбільше тайтлів у франшизі «Рідкісна знахідка». За весь час завершено 4 із 11.',
        );
    });
});

describe('community and contributions', () => {
    it('shows the entire comment, including its final words and emoji', async () => {
        const text = `${'Текст довгого коментаря. '.repeat(79)}Кінець 😁`;
        await mount(
            <Community
                data={{
                    comment: {
                        text,
                        votes: 7,
                        replies: 2,
                        created: 1767225600,
                    },
                }}
            />,
        );
        const quote = host.querySelector('blockquote');
        expect(quote?.textContent).toBe(text);
        expect(quote?.querySelectorAll('span:not(.on)')).toHaveLength(0);
    });

    it.each([
        [1, 'топ 0,01%'],
        [0.99999, 'топ 0,01%'],
        [0.9975, 'топ 0,25%'],
        [0.99, 'топ 1%'],
        [0.875, 'більше, ніж у 87,5%'],
    ] as const)(
        'describes the completion percentile %s without claiming to outrank everyone',
        async (rank, copy) => {
            await mount(
                <Together
                    data={{ ...data, status: { anime: { completed: 1114 } } }}
                    hikka={{
                        top: [],
                        users: 1000,
                        list_users: 1000,
                        titles_median: 21,
                        titles_percentile: rank,
                        genres: {},
                        sources: {},
                    }}
                />,
            );
            const summary = host.querySelector('.vs2-t')?.textContent;
            expect(summary).toContain(copy);
            expect(summary).not.toContain('100%');
        },
    );

    it('inflects both the follower count and the mutual subset', async () => {
        await mount(<Community data={{ follows: { new: 13, mutual: 3 } }} />);
        expect(host.querySelector('.vt-f')?.textContent).toBe(
            '13 нових підписників, з них 3 взаємні.',
        );
        await mount(<Community data={{ follows: { new: 21, mutual: 1 } }} />);
        expect(host.querySelector('.vt-f')?.textContent).toBe(
            '21 новий підписник, з них 1 взаємний.',
        );
    });

    it('shows the standard comment count only when the featured comment has replies', async () => {
        const comment = {
            text: 'Враження від сезону',
            votes: 9,
            replies: 2,
            created: 1767225600,
        };
        await mount(<Community data={{ comment }} />);
        const replies = host.querySelector('.qt-m .lucide-message-circle');
        expect(
            replies?.parentElement?.querySelector('.sr-only')?.textContent,
        ).toBe('2 відповіді');
        expect(replies?.closest('button')).toBeNull();
        await mount(
            <Community data={{ comment: { ...comment, replies: 0 } }} />,
        );
        expect(host.querySelector('.qt-m .lucide-message-circle')).toBeNull();
    });

    it.each([0, 1, 2])(
        'marks %i completions without dimming a completely unwatched list',
        async (watched) => {
            const top = ['first', 'second'].map((slug, i) => ({
                title: { ...title, slug },
                completions: 5 - i,
                user_completed: i < watched,
            }));
            await mount(
                <Together
                    data={data}
                    hikka={{
                        top,
                        users: 10,
                        list_users: 10,
                        titles_median: 3,
                        genres: {},
                        sources: {},
                    }}
                />,
            );
            expect(host.querySelector('.lead')?.textContent).toContain(
                `${watched} із 2`,
            );
            expect(host.querySelectorAll('.hk8 [data-muted]')).toHaveLength(
                watched === 1 ? 1 : 0,
            );
            expect(host.querySelectorAll('.hk8 .bg-completed')).toHaveLength(
                watched,
            );
            expect(host.querySelector('.hk8')?.textContent).toContain(
                '5 глядачів',
            );
            expect(host.querySelector('.hk8')?.textContent).toContain(
                '4 глядачі',
            );
        },
    );

    it('links each conversation to its content separately from the profile', async () => {
        const { community } = recapSchema.parse({
            ...data,
            community: {
                partners: [
                    {
                        username: 'reader',
                        replies: 12,
                        content: {
                            content_type: 'edit',
                            slug: '411235',
                            title: null,
                        },
                    },
                    {
                        username: 'writer',
                        replies: 4,
                        content: {
                            content_type: 'article',
                            slug: 'review',
                            title: 'Огляд',
                        },
                    },
                ],
            },
        });
        if (!community) throw new Error('Missing community data');
        await mount(<Community data={community} />);
        expect(
            Array.from(host.querySelectorAll('.pl-l a'), (link) =>
                link.getAttribute('href'),
            ),
        ).toEqual([
            '/u/reader',
            '/edit/411235',
            '/u/writer',
            '/articles/review',
        ]);
        expect(
            Array.from(
                host.querySelectorAll('.pl-l small a'),
                (link) => link.textContent,
            ),
        ).toEqual(['правка #411235', 'Огляд']);
        expect(host.querySelector('.pl-l a a')).toBeNull();
    });

    it('uses the themed avatar shape and full, correctly inflected reply counts', async () => {
        await mount(
            <Community
                data={{
                    partners: [1, 4, 12].map((replies) => ({
                        username: `reader${replies}`,
                        replies,
                    })),
                }}
            />,
        );
        expect(
            host.querySelectorAll('[data-slot="avatar"].size-12'),
        ).toHaveLength(3);
        expect(
            Array.from(
                host.querySelectorAll('.pl-n'),
                (el) => el.lastChild?.textContent,
            ),
        ).toEqual(['відповідь', 'відповіді', 'відповідей']);
    });

    it('preserves spaces across the inline edit reveal and supports newly added descriptions', async () => {
        const edit = {
            content: title,
            field: 'synopsis_ua',
            after: 'Новий текст опису.',
        };
        const edits = { total: 5, accepted: 4, pages: 3, translations: 1 };
        await mount(
            <Contribution
                data={{
                    edits,
                    featured_edit: { ...edit, before: 'Старий текст.' },
                }}
            />,
        );
        expect(host.querySelector('del')?.textContent).toBe('Старий текст.');
        expect(host.querySelector('ins')?.textContent).toBe(edit.after);
        expect(host.querySelectorAll('ins span')).toHaveLength(3);
        await mount(<Contribution data={{ edits, featured_edit: edit }} />);
        expect(host.querySelector('del')).toBeNull();
        expect(host.querySelector('ins')?.textContent).toBe(edit.after);
    });
});

describe('type of the year', () => {
    it('separates the two traits in the title from the other top-15% awards', async () => {
        const canvas = vi
            .spyOn(HTMLCanvasElement.prototype, 'getContext')
            .mockReturnValue(null);
        try {
            await mount(
                <PersonaChapter
                    data={{
                        type: 'voice',
                        suffix: 'marathon',
                        badges: ['maker'],
                        rarity: 0.0012,
                        traits: [
                            {
                                key: 'maker',
                                value: 181,
                                percentile: 0.89,
                                edits: 177,
                                favourites: 4,
                            },
                            { key: 'marathon', value: 21, percentile: 0.96 },
                            { key: 'voice', value: 288, percentile: 0.97 },
                        ],
                    }}
                />,
            );
            expect(host.querySelector('h2')?.textContent).toMatch(
                /Голос спільноти\s*× Марафонець/,
            );
            expect(host.querySelector('.ty-k')?.textContent).toContain(
                'баланс голосів та серія оновлень',
            );
            const award = host.querySelector('.ty-bd')?.textContent;
            expect(award).not.toContain('топ 15%');
            expect(award).toContain('Майстер правок');
            expect(award).toContain('топ 11%');
            expect(host.querySelector('.ty-ax')?.textContent).toContain(
                '21 день',
            );
            expect(host.querySelector('.ty-r')?.textContent).toContain('0,12%');
            const badge =
                host.querySelector<HTMLButtonElement>('.ty-bd button');
            if (!badge) throw new Error('Missing award');
            await act(async () => badge.click());
            const hint = document.getElementById(
                badge.getAttribute('aria-describedby') ?? '',
            );
            expect(hint?.getAttribute('role')).toBe('tooltip');
            expect(hint?.textContent).toContain(
                '«Внесок у Hikka» результат входить у топ 11%',
            );
            expect(hint?.textContent).toContain(
                'Відзнаку даємо за місце в топ 15%',
            );
            await act(async () => badge.click());
            expect(badge.hasAttribute('aria-describedby')).toBe(false);
        } finally {
            canvas.mockRestore();
        }
    });

    it('explains the actual rank, metric and missing rank on each trait', async () => {
        const canvas = vi
            .spyOn(HTMLCanvasElement.prototype, 'getContext')
            .mockReturnValue(null);
        try {
            await mount(
                <PersonaChapter
                    data={{
                        type: 'breadth',
                        suffix: 'marathon',
                        badges: ['voice'],
                        rarity: 0.01,
                        traits: [
                            { key: 'breadth', value: 40, percentile: 0.97 },
                            { key: 'marathon', value: 29, percentile: 0.92 },
                            { key: 'voice', value: 69, percentile: 0.87 },
                            { key: 'night', value: 0.22, percentile: 0.51 },
                        ],
                    }}
                />,
            );
            const rows =
                host.querySelectorAll<HTMLButtonElement>('.ty-ax button');
            expect(rows).toHaveLength(4);
            // The whole row is interactive, but the arrow points at the label.
            const label = rows[2].querySelector('b');
            if (!label) throw new Error('Missing trait label');
            vi.spyOn(rows[2], 'getBoundingClientRect').mockReturnValue(
                new DOMRect(24, 240, 608, 34),
            );
            vi.spyOn(label, 'getBoundingClientRect').mockReturnValue(
                new DOMRect(50, 246, 104, 22),
            );
            const hint = (row: HTMLButtonElement) =>
                document.getElementById(
                    row.getAttribute('aria-describedby') ?? '',
                )?.textContent;
            await act(async () => rows[2].focus());
            const positioner =
                document.querySelector<HTMLElement>(
                    '[role="tooltip"]',
                )?.parentElement;
            expect(positioner?.style.getPropertyValue('--anchor-width')).toBe(
                '104px',
            );
            expect(hint(rows[2])).toContain('на 69 більше голосів «за»');
            expect(hint(rows[2])).toContain(
                'Топ 13% означає, що приблизно у 87%',
            );
            await act(async () => {
                rows[2].dispatchEvent(
                    new KeyboardEvent('keydown', {
                        key: 'Escape',
                        bubbles: true,
                    }),
                );
            });
            expect(hint(rows[2])).toBeUndefined();
            await act(async () => rows[3].click());
            expect(hint(rows[3])).toContain('22% змін у списках');
            expect(hint(rows[3])).toContain('за межами топ 40%');
        } finally {
            canvas.mockRestore();
        }
    });
});

describe('title of the year', () => {
    const winner = {
        title,
        score: 9,
        native: false,
        community: 8.5,
        tens: 0,
        completed_at: 1767225600,
    };

    it.each([
        [false, 8.5, 'MAL'],
        [true, 8.5, 'Hikka'],
        [false, null, null],
    ] as const)(
        'uses yellow stars for the list score and the available average (native %s, value %s)',
        async (native, community, source) => {
            const selected = { ...winner, native, community };
            await mount(
                <Winner
                    winner={selected}
                    points={[{ ...selected, user: selected.score }]}
                />,
            );
            const labels = Array.from(
                host.querySelectorAll('.x-in dt'),
                (dt) => dt.textContent,
            );
            expect(labels).toEqual(
                source
                    ? ['Оцінка', source, 'Завершено']
                    : ['Оцінка', 'Завершено'],
            );
            expect(
                host.querySelectorAll('.x-in dd svg.text-yellow-400'),
            ).toHaveLength(source ? 2 : 1);
            const link = host.querySelector<HTMLAnchorElement>('.tape a');
            if (!link) throw new Error('Missing score link');
            await act(async () => link.focus());
            const caption = host.querySelector('.tape-w .score-caption');
            expect(caption?.textContent).toContain('Оцінка 9');
            expect(
                caption?.querySelectorAll('svg.text-muted-foreground'),
            ).toHaveLength(source ? 2 : 1);
            if (source) {
                expect(caption?.textContent).toContain(`${source} 8,5`);
                expect(link.getAttribute('aria-label')).toContain(
                    `${source} 8,5`,
                );
            }
        },
    );

    it('links scores and crosses to their titles without changing the winner', async () => {
        const { scores } = recapSchema.parse({
            ...data,
            scores: {
                points: [
                    { ...winner, user: 9 },
                    [8, null],
                    {
                        ...winner,
                        title: {
                            ...title,
                            content_type: 'manga',
                            slug: 'other',
                        },
                        user: 10,
                    },
                    {
                        ...winner,
                        title: {
                            ...title,
                            content_type: 'novel',
                            slug: 'book',
                        },
                        user: 10,
                    },
                ],
            },
        });
        await mount(
            <Winner
                winner={{
                    ...winner,
                    score: 10,
                    tens: 2,
                    title: { ...title, content_type: 'novel', slug: 'book' },
                }}
                points={scores?.points ?? []}
            />,
        );
        const cells = host.querySelectorAll<HTMLElement>('.tape > *');
        expect(Array.from(cells, (cell) => cell.getAttribute('href'))).toEqual([
            '/anime/rare',
            null,
            '/manga/other',
            '/novel/book',
        ]);
        expect(cells[1].tagName).toBe('BUTTON');
        expect(cells[2].querySelector('svg')).toBeTruthy();
        await act(async () => {
            cells[0].focus();
            for (const cell of [cells[0], cells[1]]) {
                cell.dispatchEvent(
                    new KeyboardEvent('keydown', {
                        key: 'ArrowRight',
                        bubbles: true,
                    }),
                );
            }
        });
        expect(document.activeElement).toBe(cells[2]);
        expect(host.querySelector('.score-caption')?.textContent).toContain(
            'Оцінка 10',
        );
        expect(host.querySelector('.x-in h3 a')?.getAttribute('href')).toBe(
            '/novel/book',
        );
    });

    it('opens the selection criteria in the same tooltip used for traits', async () => {
        await mount(<Winner winner={winner} points={[]} />);
        const button = host.querySelector<HTMLButtonElement>(
            '[aria-label="Як обираємо тайтл року"]',
        );
        if (!button) throw new Error('Missing selection criteria');
        await act(async () => button.click());
        const hint = document.getElementById(
            button.getAttribute('aria-describedby') ?? '',
        );
        expect(hint?.getAttribute('role')).toBe('tooltip');
        expect(hint?.textContent).toContain('щонайменше 7 із 10');
        expect(hint?.textContent).toContain('За однакових оцінок');
        await act(async () => button.click());
        expect(button.hasAttribute('aria-describedby')).toBe(false);
    });

    const recording = {
        title: '10:15 Saturday Night',
        artist: 'The Cure',
        url: 'https://a.animethemes.moe/Example-OP1.ogg',
    };

    async function flushOpening() {
        // React Query schedules the result notification on the next tick.
        await act(async () => {
            await new Promise((done) => setTimeout(done, 0));
        });
    }

    it('only looks up an approaching anime card, even without Hikka music', async ({
        onTestFinished,
    }) => {
        let approach: (() => void) | undefined;
        vi.stubGlobal(
            'IntersectionObserver',
            class {
                constructor(
                    private readonly report: (
                        entries: Pick<
                            IntersectionObserverEntry,
                            'target' | 'isIntersecting' | 'intersectionRatio'
                        >[],
                    ) => void,
                ) {}
                observe(target: Element) {
                    if (target.matches('.x-card')) {
                        approach = () =>
                            this.report([
                                {
                                    target,
                                    isIntersecting: true,
                                    intersectionRatio: 1,
                                },
                            ]);
                    }
                }
                unobserve() {}
                disconnect() {}
            },
        );
        const lookup = vi
            .spyOn(animeThemes, 'loadOpening')
            .mockResolvedValue(recording);
        onTestFinished(() => lookup.mockRestore());
        await mount(
            <Winner
                winner={{
                    ...winner,
                    title: { ...title, content_type: 'manga' },
                }}
                points={[]}
            />,
        );
        expect(approach).toBeUndefined();
        expect(lookup).not.toHaveBeenCalled();
        await mount(<Winner winner={winner} points={[]} />);

        expect(lookup).not.toHaveBeenCalled();
        await act(async () => approach?.());
        await flushOpening();
        expect(lookup).toHaveBeenCalledTimes(1);
        expect(host.querySelector('.op')?.textContent).toContain(
            recording.title,
        );
        expect(host.querySelector('audio')?.getAttribute('src')).toBeNull();
    });

    it('uses a direct Spotify link or a title-only music search, never a truncated author', async ({
        onTestFinished,
    }) => {
        const lookup = vi
            .spyOn(animeThemes, 'loadOpening')
            .mockResolvedValue(null);
        onTestFinished(() => lookup.mockRestore());
        const track = '10:15 Saturday Night (Remastered 2020)';
        const opening = async (spotify: string | null) => {
            const { title_of_year } = recapSchema.parse({
                ...data,
                title_of_year: {
                    ...winner,
                    opening: { author: 'The', title: track, spotify },
                },
            });
            await mount(
                <Opening
                    slug="example"
                    fallback={title_of_year?.opening}
                    revealed
                />,
            );
            await flushOpening();
            expect(host.querySelector('audio')).toBeNull();
            return host.querySelector<HTMLAnchorElement>('.op a');
        };
        const link = await opening(null);
        expect(link?.textContent).not.toContain('The');
        expect(new URL(link?.href ?? '').searchParams.get('q')).toBe(track);
        const spotify = 'https://open.spotify.com/track/123';
        expect((await opening(spotify))?.href).toBe(spotify);
        expect(
            (await opening('https://open.spotify.com.example.test/track/123'))
                ?.href,
        ).toBe(
            `https://music.youtube.com/search?q=${encodeURIComponent(track)}`,
        );
    });

    function mockOpeningAudio() {
        const audio = host.querySelector('audio');
        if (!audio) throw new Error('Missing audio');
        let paused = true;
        Object.defineProperty(audio, 'paused', { get: () => paused });
        const play = vi.fn(async () => {
            paused = false;
            audio.dispatchEvent(new Event('playing'));
        });
        audio.play = play;
        audio.pause = vi.fn(() => {
            paused = true;
            audio.dispatchEvent(new Event('pause'));
        });
        return { audio, play };
    }

    it('waits for Play and reuses the recording after a blocked first play and a pause', async () => {
        const lookup = vi
            .spyOn(animeThemes, 'loadOpening')
            .mockResolvedValue(recording);
        try {
            await mount(
                <Opening
                    slug="example"
                    fallback={{
                        title: 'Another song',
                        spotify: 'https://open.spotify.com/track/wrong',
                    }}
                    revealed
                />,
            );
            await flushOpening();
            const button = host.querySelector<HTMLButtonElement>('.op button');
            const { audio, play } = mockOpeningAudio();
            if (!button) throw new Error('Missing opening controls');
            expect(lookup).toHaveBeenCalledTimes(1);
            expect(host.textContent).toContain(recording.title);
            expect(host.textContent).toContain(recording.artist);
            expect(host.textContent).not.toContain('Another song');
            expect(host.querySelector('.op a')?.textContent).toBe(
                'YouTube Music',
            );
            expect(audio.hasAttribute('src')).toBe(false);
            play.mockRejectedValueOnce(
                new DOMException('Gesture required', 'NotAllowedError'),
            );
            await act(async () => button.click());
            expect(audio.src).toBe(recording.url);
            expect(host.textContent).toContain('Натисни ще раз');
            expect(host.textContent).toContain('The Cure');
            await act(async () => button.click());
            expect(button.getAttribute('aria-label')).toBe(
                'Призупинити опенінґ',
            );
            await act(async () => button.click());
            expect(audio.pause).toHaveBeenCalledTimes(1);
            await act(async () => button.click());
            expect(audio.play).toHaveBeenCalledTimes(3);
            expect(lookup).toHaveBeenCalledTimes(1);
            await mount(null);
            expect(audio.pause).toHaveBeenCalledTimes(2);
        } finally {
            lookup.mockRestore();
        }
    });

    it('keeps one opening playing through scrolling, fading and returning to the winner', async () => {
        let visibility!: (ratio: number) => void;
        vi.stubGlobal(
            'IntersectionObserver',
            class {
                constructor(
                    report: (entries: { intersectionRatio: number }[]) => void,
                ) {
                    visibility = (intersectionRatio) =>
                        report([{ intersectionRatio }]);
                }
                observe() {}
                disconnect() {}
            },
        );
        const lookup = vi
            .spyOn(animeThemes, 'loadOpening')
            .mockResolvedValue(recording);
        const show = (revealed: boolean) =>
            mount(
                <div className="recap">
                    <Opening slug="example" revealed={revealed} />
                </div>,
            );
        const mini = () => host.querySelector('.recap > .op-mini');
        const click = (selector: string) =>
            act(async () => {
                const button = host.querySelector<HTMLButtonElement>(selector);
                if (!button) throw new Error(`Missing ${selector}`);
                button.click();
            });
        try {
            await show(true);
            await flushOpening();
            await act(async () => visibility(0));
            expect(mini()).toBeNull();
            await act(async () => visibility(1));
            const { audio } = mockOpeningAudio();
            await click('.op button');
            await act(async () => {
                audio.dispatchEvent(new Event('waiting'));
            });
            expect(
                host.querySelector('.op button')?.getAttribute('aria-label'),
            ).toBe('Скасувати завантаження опенінґу');
            await act(async () => {
                audio.dispatchEvent(new Event('playing'));
            });
            audio.currentTime = 22;
            expect(mini()).toBeNull();
            await act(async () => visibility(0.2));
            expect(mini()?.textContent).toContain('The Cure');
            expect(mini()?.textContent).toContain('10:15 Saturday Night');
            expect(host.querySelectorAll('audio')).toHaveLength(1);
            expect(audio.pause).not.toHaveBeenCalled();
            await click('.op-mini .op-b');
            expect(audio.paused).toBe(true);
            await click('.op-mini .op-b');
            await act(async () => visibility(1));
            expect(mini()).toBeNull();
            await show(false);
            expect(mini()).toBeTruthy();
            expect(audio.currentTime).toBe(22);
            expect(audio.paused).toBe(false);
            expect(audio.play).toHaveBeenCalledTimes(2);
            expect(lookup).toHaveBeenCalledTimes(1);
            await click('.op-mini [aria-label="Зупинити й закрити плеєр"]');
            expect(audio.paused).toBe(true);
            expect(audio.currentTime).toBe(0);
            expect(mini()).toBeNull();
            await show(true);
            await click('.op button');
            await act(async () => visibility(0));
            expect(mini()).toBeTruthy();
            await act(async () => {
                audio.dispatchEvent(new Event('ended'));
            });
            expect(mini()).toBeNull();
        } finally {
            lookup.mockRestore();
        }
    });

    it('cancels the metadata request when leaving the recap', async ({
        onTestFinished,
    }) => {
        const lookup = vi
            .spyOn(animeThemes, 'loadOpening')
            .mockReturnValue(new Promise(() => {}));
        onTestFinished(() => lookup.mockRestore());
        await mount(<Opening slug="example" revealed />);
        expect(host.querySelector('audio')).toBeNull();
        const signal = lookup.mock.calls[0][2];
        expect(signal.aborted).toBe(false);
        await mount(null);
        expect(signal.aborted).toBe(true);
    });

    it('keeps the fallback reachable on API errors and hides the row without music', async ({
        onTestFinished,
    }) => {
        const lookup = vi
            .spyOn(animeThemes, 'loadOpening')
            .mockRejectedValue(new Error('Offline'));
        onTestFinished(() => lookup.mockRestore());
        const spotify = 'https://open.spotify.com/track/123';
        await mount(
            <Opening
                slug="example"
                fallback={{ title: 'Nirvana', spotify }}
                revealed
            />,
        );
        await flushOpening();
        expect(host.querySelector('.op a')?.getAttribute('href')).toBe(spotify);
        expect(host.querySelector('.op button')).toBeNull();
        await mount(<Opening slug="example" revealed />);
        expect(host.querySelector('.op')).toBeNull();
    });
});

describe('rare titles', () => {
    it('fills each row left to right before starting the next one', async () => {
        await mount(
            <Gems
                gems={{ count: 1, titles: [{ ...rare, list_count: 82 }] }}
                users={6400}
            />,
        );
        const dots = host
            .querySelector('figure path')
            ?.getAttribute('d')
            ?.match(/M[^M]+/g);
        expect(dots).toHaveLength(82);
        expect(dots?.slice(0, 2)).toEqual(['M0.5 0.5h0', 'M1.5 0.5h0']);
        expect(dots?.slice(79)).toEqual([
            'M79.5 0.5h0',
            'M0.5 1.5h0',
            'M1.5 1.5h0',
        ]);
    });

    it('supports a single listed copy and keeps linked posters outside the selection buttons', async () => {
        await mount(
            <Gems
                gems={{ count: 1, titles: [rare] }}
                users={150000}
                popular={{
                    title: {
                        ...title,
                        slug: 'popular',
                        title_ua: 'Популярний тайтл',
                    },
                    list_count: 75000,
                }}
            />,
        );
        const rows = host.querySelectorAll<HTMLButtonElement>('li button');
        expect(rows).toHaveLength(2);
        expect(host.querySelector('li a')?.getAttribute('href')).toBe(
            '/anime/rare',
        );
        expect(host.querySelector('button a, a button')).toBeNull();
        expect(rows[0].getAttribute('aria-pressed')).toBe('true');
        expect(host.querySelector('figcaption')?.textContent).toContain(
            'менш ніж 0,01%',
        );
        expect(host.querySelector('figure path')?.getAttribute('d')).toMatch(
            /^M[^M]+$/,
        );
        await act(async () => rows[1].click());
        await act(async () => {
            window.dispatchEvent(new Event('resize'));
        });
        expect(rows[1].getAttribute('aria-pressed')).toBe('true');
        expect(host.querySelector('figcaption')?.textContent).toContain('50%');
        expect(host.querySelector('figcaption a')?.textContent).toBe(
            'Популярний тайтл',
        );
    });

    it('does not repeat the same title as a popular comparison', async () => {
        await mount(
            <Gems
                gems={{ count: 1, titles: [rare] }}
                users={5000}
                popular={rare}
            />,
        );
        expect(host.querySelectorAll('li')).toHaveLength(1);
    });
});

describe('scores', () => {
    it('highlights one author’s verdicts with their shares in the recap', async () => {
        await mount(
            <Scores
                scores={undefined}
                reviews={{ yes: 18, maybe: 2, no: 3 }}
            />,
        );
        const buttons = host.querySelectorAll<HTMLButtonElement>('.rvw button');
        expect(Array.from(buttons, (button) => button.textContent)).toEqual([
            '18',
            '2',
            '3',
        ]);
        expect(host.textContent).toContain('78% «Рекомендую»');
        await act(async () => buttons[2].click());
        expect(buttons[2].getAttribute('aria-pressed')).toBe('true');
        expect(host.textContent).toContain('13% «Не рекомендую»');
        await act(async () => buttons[2].click());
        expect(buttons[2].getAttribute('aria-pressed')).toBe('false');
        expect(host.textContent).toContain('78% «Рекомендую»');
    });

    it('opens with the most common verdict even when no titles were recommended', async () => {
        await mount(
            <Scores scores={undefined} reviews={{ yes: 0, maybe: 1, no: 4 }} />,
        );
        expect(host.textContent).toContain('80% «Не рекомендую»');
    });

    it('retains the title-level summary and filter in comments', async () => {
        const onChange = vi.fn();
        await mount(
            <ReviewStatsCard
                stats={{ yes: 18, maybe: 2, no: 3 }}
                value="yes"
                onChange={onChange}
            />,
        );
        expect(host.textContent).toContain('Здебільшого радять');
        const buttons = host.querySelectorAll('button');
        await act(async () => buttons[0].click());
        expect(onChange).toHaveBeenLastCalledWith(null);
        await act(async () => buttons[1].click());
        expect(onChange).toHaveBeenLastCalledWith('maybe');
    });

    it('keeps titles without a comparison in the full table but out of the chart', async () => {
        const { scores } = recapSchema.parse({
            ...data,
            scores: {
                points: [
                    [8, null],
                    [7, 8.45],
                ],
                compared: 1,
                below: 1,
                mean_gap: -1.45,
            },
        });
        await mount(<Scores scores={scores} reviews={undefined} />);
        expect(host.querySelectorAll('figure button')).toHaveLength(1);
        expect(host.querySelector('summary')?.textContent).toContain('2');
        expect(host.querySelector('table')).toBeNull();
        const details = host.querySelector('details');
        if (!details) throw new Error('Missing scores disclosure');
        await act(async () => {
            details.open = true;
            details.dispatchEvent(new Event('toggle'));
        });
        expect(details.textContent).toContain('Їх не враховано на графіку');
        const rows = Array.from(details.querySelectorAll('tbody tr'), (row) =>
            Array.from(row.querySelectorAll('td'), (cell) => cell.textContent),
        );
        expect(rows).toEqual([
            ['№ 1', '8 з 10', '—', '—'],
            ['№ 2', '7 з 10', '8,45 з 10', '-1,45'],
        ]);
        expect(
            details.querySelectorAll(
                'tbody td:nth-child(2) svg.text-yellow-400',
            ),
        ).toHaveLength(2);
        expect(
            details.querySelectorAll(
                'tbody td:nth-child(3) svg.text-muted-foreground',
            ),
        ).toHaveLength(1);
        expect(details.querySelector('tbody td:nth-child(4) svg')).toBeNull();
    });

    it.each(['mouse', 'click', 'keyboard'])(
        'keeps the selected link when entering the score caption by %s',
        async (input) => {
            const { scores } = recapSchema.parse({
                ...data,
                scores: {
                    compared: 2,
                    points: ['first', 'second'].map((slug, i) => ({
                        title: { ...title, slug },
                        user: i ? 10 : 6,
                        community: 8,
                        native: true,
                        completed_at: 1767225600 + i,
                    })),
                },
            });
            await mount(<Scores scores={scores} reviews={undefined} />);
            const point = host.querySelector<HTMLButtonElement>(
                '.score-chart button',
            );
            const link = () =>
                host.querySelector<HTMLAnchorElement>(
                    'figcaption .title-preview h3 a',
                );
            if (!point) throw new Error('Missing score point');
            expect(link()?.getAttribute('href')).toBe('/anime/second');
            await act(async () => {
                if (input === 'keyboard') point.focus();
                else if (input === 'click') {
                    point.click();
                    point.nextElementSibling?.dispatchEvent(
                        Object.assign(
                            new Event('pointermove', { bubbles: true }),
                            {
                                pointerType: 'mouse',
                            },
                        ),
                    );
                } else
                    point.dispatchEvent(
                        Object.assign(
                            new Event('pointermove', { bubbles: true }),
                            { pointerType: 'mouse' },
                        ),
                    );
            });
            expect(link()?.getAttribute('href')).toBe('/anime/first');
            await act(async () => {
                if (input === 'keyboard') link()?.focus();
                else
                    point.dispatchEvent(
                        Object.assign(
                            new MouseEvent('pointerout', {
                                bubbles: true,
                                relatedTarget: link(),
                            }),
                            { pointerType: 'mouse' },
                        ),
                    );
            });
            expect(link()?.getAttribute('href')).toBe('/anime/first');
            await act(async () => {
                if (input === 'keyboard') link()?.blur();
                else
                    link()?.dispatchEvent(
                        Object.assign(
                            new MouseEvent('pointerout', {
                                bubbles: true,
                                relatedTarget: document.body,
                            }),
                            { pointerType: 'mouse' },
                        ),
                    );
            });
            expect(link()?.getAttribute('href')).toBe('/anime/second');
        },
    );

    it('marks both sources with a muted star and shows the source when the star is tapped', async () => {
        const { scores } = recapSchema.parse({
            ...data,
            scores: {
                points: [false, true].map((native) => ({
                    title: { ...title, slug: native ? 'second' : 'first' },
                    user: 8,
                    community: native ? 7.5 : 8.45,
                    native,
                    completed_at: 1767225600,
                })),
                compared: 2,
            },
        });
        await mount(<Scores scores={scores} reviews={undefined} />);
        const details = host.querySelector('details');
        if (!details) throw new Error('Missing scores disclosure');
        await act(async () => {
            details.open = true;
            details.dispatchEvent(new Event('toggle'));
        });
        const buttons = host.querySelectorAll<HTMLButtonElement>(
            '.score-chart button',
        );
        const stars = details.querySelectorAll('tbody td:nth-child(3) svg');
        expect(stars).toHaveLength(2);
        for (const [index, source] of ['MAL', 'Hikka'].entries()) {
            await act(async () => buttons[index].focus());
            const caption = host.querySelector(
                'figcaption .title-preview p:last-child',
            );
            expect(caption?.textContent).toContain(source);
            expect(
                caption?.querySelectorAll('svg.text-muted-foreground'),
            ).toHaveLength(1);
            await act(async () => {
                stars[index].dispatchEvent(
                    Object.assign(new Event('pointerup', { bubbles: true }), {
                        pointerType: 'touch',
                    }),
                );
            });
            expect(
                document.querySelector('[role="tooltip"]')?.textContent,
            ).toBe(source);
        }
    });
});

function seedRecapPage(isPrivate: boolean, comments: number | null = 0) {
    client.setQueryData(userProfileOptions({ path: { username } }).queryKey, {
        username,
        reference: 'reader-id',
        created: 1,
        updated: null,
        flags: [],
        description: null,
        links: [],
        cover: null,
        active: true,
        avatar: '',
        role: 'user',
        is_followed: false,
    });
    client.setQueryData(recapOptions(username).queryKey, {
        name: RECAP_NAME,
        private: isPrivate,
        container:
            comments === null
                ? null
                : {
                      container_type: 'year_summary',
                      comments_count: comments,
                      slug: 'container-id',
                  },
        created: 1,
        updated: 2,
        data: { version: 2, status: { anime: { completed: 5 } } },
    });
}

describe('recap navigation', () => {
    it.for([true, false])(
        'offers the discussion only on a public recap (private %s)',
        async (isPrivate) => {
            viewer.user = { username, reference: 'reader-id' };
            seedRecapPage(isPrivate);
            await mount(<RecapPage username={username} />);
            expect(!!host.querySelector('#discussion')).toBe(!isPrivate);
            expect(!!host.querySelector('#start a[href="#discussion"]')).toBe(
                !isPrivate,
            );
            expect(host.querySelector('#start')?.textContent).toContain(
                isPrivate ? 'Показувати всім' : 'Обговорити',
            );
        },
    );

    it('omits the discussion shortcut if the recap has no comment container', async () => {
        seedRecapPage(false, null);
        await mount(<RecapPage username={username} />);
        expect(host.querySelector('#start a[href="#discussion"]')).toBeNull();
        expect(host.querySelector('#start')?.textContent).toContain(
            'Поділитися',
        );
    });

    it('links to existing comments even after the owner hides the recap', async () => {
        viewer.user = { username, reference: 'reader-id' };
        seedRecapPage(true, 12);
        await mount(<RecapPage username={username} />);
        expect(
            host.querySelector('#start a[href="#discussion"]')?.textContent,
        ).toContain('12');
        expect(host.querySelector('#discussion')).toBeTruthy();
    });

    it('puts the discussion first for visitors and jumps with focus in the same history entry', async () => {
        Element.prototype.scrollIntoView = () => {};
        replace.mockClear();
        seedRecapPage(false, 3);
        await mount(<RecapPage username={username} />);
        const link = host.querySelector<HTMLAnchorElement>(
            '.hero-actions > :first-child',
        );
        expect(link?.getAttribute('href')).toBe('#discussion');
        expect(link?.getAttribute('aria-label')).toBe('3 коментарі');
        await act(async () => link?.click());
        expect(document.activeElement?.id).toBe('discussion');
        expect(replace).toHaveBeenCalledExactlyOnceWith(
            '.',
            expect.objectContaining({ hash: 'discussion' }),
        );
    });

    it('keeps a linked thread reachable on a private recap', async () => {
        viewer.user = { username, reference: 'reader-id' };
        seedRecapPage(true);
        await mount(<RecapPage username={username} comment="thread-id" />);
        expect(host.querySelector('#discussion')?.textContent).toContain(
            'Усі коментарі',
        );
    });

    it.for([true, false])(
        'keeps the chapter layout stable across toolbar resizes only on touch screens (coarse pointer %s)',
        async (touch, { onTestFinished }) => {
            const canvas = vi
                .spyOn(HTMLCanvasElement.prototype, 'getContext')
                .mockReturnValue(null);
            onTestFinished(() => canvas.mockRestore());
            vi.stubGlobal('matchMedia', (query: string) => ({
                matches: query === '(pointer: coarse)' && touch,
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
            }));
            vi.stubGlobal('innerWidth', 390);
            vi.stubGlobal('innerHeight', 700);
            seedRecapPage(false);
            await mount(<RecapPage username={username} />);
            const main = host.querySelector('main');
            const section = host.querySelector('.sh');
            const stage = host.querySelector('.sh-stage');
            if (!main || !section || !stage)
                throw new Error('Missing share chapter');
            const stageHeight = vi
                .spyOn(stage, 'clientHeight', 'get')
                .mockReturnValue(760);
            onTestFinished(() => stageHeight.mockRestore());
            const resize = async (width: number, height: number) => {
                vi.stubGlobal('innerWidth', width);
                vi.stubGlobal('innerHeight', height);
                await act(async () => {
                    window.dispatchEvent(new Event('resize'));
                });
            };
            await resize(390, 700);
            expect(section.hasAttribute('data-unpinned')).toBe(true);
            await resize(390, 820);
            expect(main.style.getPropertyValue('--story-height')).toBe(
                touch ? '700px' : '820px',
            );
            expect(main.hasAttribute('data-short')).toBe(touch);
            expect(section.hasAttribute('data-unpinned')).toBe(touch);
            await resize(390, 700);
            expect(section.hasAttribute('data-unpinned')).toBe(true);
            await resize(844, 390);
            expect(main.style.getPropertyValue('--story-height')).toBe('390px');
            await resize(430, 840);
            expect(main.hasAttribute('data-short')).toBe(false);
            expect(section.hasAttribute('data-unpinned')).toBe(false);
        },
    );

    it('keeps the section menu and rail available as the header hides and returns', async ({
        onTestFinished,
    }) => {
        const canvas = vi
            .spyOn(HTMLCanvasElement.prototype, 'getContext')
            .mockReturnValue(null);
        onTestFinished(() => canvas.mockRestore());
        const height = vi
            .spyOn(document.documentElement, 'scrollHeight', 'get')
            .mockReturnValue(innerHeight + 600);
        onTestFinished(() => height.mockRestore());
        vi.stubGlobal('scrollY', 0);
        seedRecapPage(false);
        await mount(<RecapPage username={username} />);
        const recap = host.querySelector('.recap');
        if (!recap) throw new Error('Missing recap');
        const scroll = async (y: number) => {
            vi.stubGlobal('scrollY', y);
            await act(async () => {
                window.dispatchEvent(new Event('scroll'));
                await new Promise<void>((done) =>
                    requestAnimationFrame(() => done()),
                );
            });
            return recap.classList.contains('header-hidden');
        };
        expect(recap.classList.contains('scrolled')).toBe(false);
        expect(await scroll(42)).toBe(false);
        expect(await scroll(100)).toBe(true);
        expect(recap.querySelector('.hd-menu')).toBeTruthy();
        expect(recap.querySelector('.hd-bar .hd-menu')).toBeNull();
        expect(recap.querySelector('.rail a[href="#share"]')).toBeTruthy();
        expect(await scroll(95)).toBe(true);
        expect(await scroll(86)).toBe(false);
        expect(recap.classList.contains('scrolled')).toBe(true);
        expect(await scroll(90)).toBe(false);
        expect(await scroll(105)).toBe(true);
        expect(await scroll(670)).toBe(true);
        expect(await scroll(600)).toBe(true);
        expect(await scroll(0)).toBe(false);
        expect(recap.classList.contains('scrolled')).toBe(false);
    });

    it('jumps between chapters without adding history entries', async () => {
        const jumps: string[] = [];
        Element.prototype.scrollIntoView = function () {
            jumps.push(this.id);
        };
        replace.mockClear();
        seedRecapPage(false);
        await mount(<RecapPage username={username} />);
        const link = host.querySelector<HTMLElement>('.rail a[href="#share"]');
        const click = (init?: MouseEventInit) => {
            const event = new MouseEvent('click', {
                bubbles: true,
                cancelable: true,
                ...init,
            });
            link?.dispatchEvent(event);
            return event;
        };

        expect(click().defaultPrevented).toBe(true);
        expect(jumps).toEqual(['share']);
        expect(document.activeElement?.id).toBe('share');
        expect(replace).toHaveBeenCalledExactlyOnceWith(
            '.',
            expect.objectContaining({ hash: 'share', search: true }),
        );

        expect(click({ metaKey: true }).defaultPrevented).toBe(false);
        expect(replace).toHaveBeenCalledOnce();
    });

    it('closes the chapter menu once a chapter is picked and focuses the chapter', async () => {
        Element.prototype.scrollIntoView = () => {};
        seedRecapPage(false);
        await mount(<RecapPage username={username} />);
        await act(async () =>
            host.querySelector<HTMLElement>('.hd-menu')?.click(),
        );
        const item = document.querySelector<HTMLElement>(
            '[role="menuitem"][href="#share"]',
        );
        expect(item).toBeTruthy();
        await act(async () => item?.click());
        await vi.waitFor(() =>
            expect(document.querySelector('[role="menu"]')).toBeNull(),
        );
        await vi.waitFor(() =>
            expect(document.activeElement?.id).toBe('share'),
        );
    });

    it('lands a chapter link where its chart is fully drawn', async ({
        onTestFinished,
    }) => {
        vi.stubGlobal('innerHeight', 1000);
        vi.stubGlobal('matchMedia', () => ({
            matches: false,
            addEventListener() {},
            removeEventListener() {},
        }));
        const rects = vi
            .spyOn(Element.prototype, 'getBoundingClientRect')
            .mockImplementation(function (this: Element) {
                return this.hasAttribute('data-inline')
                    ? new DOMRect(0, 900, 300, 200)
                    : new DOMRect(0, 0, 300, 1200);
            });
        onTestFinished(() => rects.mockRestore());
        await mount(
            <main>
                <div id="hours">
                    <Hours
                        data={Object.assign({}, data, {
                            time: { anime_by_month: Array(12).fill(600) },
                        })}
                    />
                </div>
            </main>,
        );
        expect(
            host.querySelector<HTMLElement>('#hours')?.style.scrollMarginTop,
        ).toBe('-220px');
    });
});

describe('recap sharing', () => {
    const coverSwitch = () =>
        host.querySelector<HTMLElement>('#start [role="switch"]');
    const gallerySwitch = () =>
        host.querySelector<HTMLElement>('#share [role="switch"]');

    it('lets visitors copy the public link or reach cards without visibility controls', async () => {
        const fetcher = vi.fn();
        vi.stubGlobal('fetch', fetcher);
        const writeText = vi.fn(async () => {});
        vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
        seedRecapPage(false);
        await mount(<RecapPage username={username} />);
        expect(coverSwitch()).toBeNull();
        expect(gallerySwitch()).toBeNull();
        await act(async () =>
            host.querySelector<HTMLButtonElement>('#start button')?.click(),
        );
        expect(
            document.querySelector('[role="menuitem"][href="#share"]'),
        ).toBeTruthy();
        const copy = [
            ...document.querySelectorAll<HTMLElement>('[role="menuitem"]'),
        ].find((el) => el.textContent.includes('Копіювати'));
        await act(async () => copy?.click());
        expect(writeText).toHaveBeenCalledExactlyOnceWith(
            location.origin + location.pathname,
        );
        expect(fetcher).not.toHaveBeenCalled();
    });

    it('lets owners go straight to their cards without publishing', async () => {
        const fetcher = vi.fn();
        vi.stubGlobal('fetch', fetcher);
        Element.prototype.scrollIntoView = () => {};
        replace.mockClear();
        viewer.user = { username, reference: 'reader-id' };
        seedRecapPage(true);
        await mount(<RecapPage username={username} />);
        expect(
            host.querySelector('#start button[aria-label="Поділитися"]'),
        ).toBeNull();
        await act(async () =>
            host
                .querySelector<HTMLAnchorElement>('#start a[href="#share"]')
                ?.click(),
        );
        expect(document.activeElement?.id).toBe('share');
        expect(replace).toHaveBeenCalledExactlyOnceWith(
            '.',
            expect.objectContaining({ hash: 'share' }),
        );
        expect(fetcher).not.toHaveBeenCalled();
    });

    it('locks both switches while publishing and only shows sharing and comments on success', async () => {
        let publish: () => void;
        const fetcher = vi.fn(
            () =>
                new Promise<Response>((resolve) => {
                    publish = () => resolve(Response.json({ private: false }));
                }),
        );
        vi.stubGlobal('fetch', fetcher);
        viewer.user = { username, reference: 'reader-id' };
        seedRecapPage(true);
        await mount(<RecapPage username={username} />);
        const top = coverSwitch();
        const end = gallerySwitch();
        expect(top?.id).not.toBe(end?.id);
        expect(top?.getAttribute('aria-checked')).toBe('false');
        await act(async () => top?.click());
        await vi.waitFor(() => {
            expect(top?.getAttribute('aria-disabled')).toBe('true');
            expect(end?.getAttribute('aria-disabled')).toBe('true');
        });
        expect(host.textContent).not.toContain('Копіювати посилання');
        expect(host.querySelector('#discussion')).toBeNull();
        await act(async () => end?.click());
        expect(fetcher).toHaveBeenCalledTimes(1);
        await act(async () => publish());
        await vi.waitFor(() => {
            expect(top?.getAttribute('aria-checked')).toBe('true');
            expect(end?.getAttribute('aria-checked')).toBe('true');
        });
        expect(host.querySelector('#start a[href="#discussion"]')).toBeTruthy();
        expect(
            host.querySelector('#start button[aria-label="Поділитися"]'),
        ).toBeTruthy();
        expect(host.querySelector('#share')?.textContent).toContain(
            'Копіювати посилання',
        );
        expect(fetcher).toHaveBeenCalledTimes(1);
    });

    it('hides the share link and updates both switches when the owner makes the recap private from the cover', async () => {
        const fetcher = vi.fn(async (_request: Request) =>
            Response.json({ private: true }),
        );
        vi.stubGlobal('fetch', fetcher);
        viewer.user = { username, reference: 'reader-id' };
        seedRecapPage(false);
        await mount(<RecapPage username={username} />);
        expect(coverSwitch()?.getAttribute('aria-checked')).toBe('true');
        await act(async () => coverSwitch()?.click());
        await vi.waitFor(() =>
            expect(gallerySwitch()?.getAttribute('aria-checked')).toBe('false'),
        );
        expect(await fetcher.mock.calls[0][0].json()).toEqual({
            private: true,
        });
        expect(coverSwitch()?.getAttribute('aria-checked')).toBe('false');
        expect(
            host.querySelector('#start button[aria-label="Поділитися"]'),
        ).toBeNull();
        expect(host.textContent).not.toContain('Копіювати посилання');
        expect(host.querySelector('#discussion')).toBeNull();
    });

    it('keeps both controls private when publication fails', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => new Response(null, { status: 503 })),
        );
        viewer.user = { username, reference: 'reader-id' };
        seedRecapPage(true);
        await mount(<RecapPage username={username} />);
        await act(async () => coverSwitch()?.click());
        await vi.waitFor(() => expect(client.isMutating()).toBe(0));
        expect(coverSwitch()?.hasAttribute('data-disabled')).toBe(false);
        expect(coverSwitch()?.getAttribute('aria-checked')).toBe('false');
        expect(gallerySwitch()?.getAttribute('aria-checked')).toBe('false');
        expect(document.body.textContent).not.toContain('Копіювати посилання');
        expect(host.querySelector('#discussion')).toBeNull();
    });

    it('keeps the recap private through the final chapter and withholds cached data from visitors', async ({
        onTestFinished,
    }) => {
        const canvas = vi
            .spyOn(HTMLCanvasElement.prototype, 'getContext')
            .mockReturnValue(null);
        onTestFinished(() => canvas.mockRestore());
        const fetcher = vi.fn();
        vi.stubGlobal('fetch', fetcher);
        seedRecapPage(true);
        viewer.user = { username: 'Reader', reference: 'reader-id' };
        // jsdom gives every chapter a top of zero, putting the reader at the end.
        await mount(<RecapPage username={username} />);
        expect(
            host
                .querySelector('.rail a[aria-current="location"]')
                ?.getAttribute('href'),
        ).toBe('#share');
        expect(localStorage.getItem(`hikka:${RECAP_NAME}:seen:reader-id`)).toBe(
            '1',
        );
        expect(
            host.querySelector('[role="switch"]')?.getAttribute('aria-checked'),
        ).toBe('false');
        expect(host.textContent).not.toContain('Копіювати посилання');
        viewer.user = { username: 'SomeoneElse', reference: 'other' };
        await mount(<RecapPage username={username} />);
        expect(host.querySelector('.recap')).toBeNull();
        expect(host.textContent).toContain('Підсумки недоступні');
        expect(fetcher).not.toHaveBeenCalled();
    });

    it('provides the filled Hikka vote icon for the comment export', async () => {
        const community = {
            comment: {
                text: 'Враження',
                votes: 9,
                replies: 2,
                created: 1767225600,
            },
            follows: { new: 3, mutual: 1 },
        };
        await mount(
            <Share
                {...share}
                data={{ ...data, community }}
                owner={false}
                hiddenDigest={false}
            />,
        );
        const icon = host.querySelector(
            'canvas[data-card="comment"] svg.lucide-arrow-big-up',
        );
        expect(icon?.getAttribute('fill')).toBe('#65efbe');
        expect(icon?.getAttribute('stroke')).toBe('#65efbe');
    });

    it('lets a visitor navigate cards with reduced motion and keeps keyboard focus on the selected preview', async () => {
        await mount(<Share {...share} owner={false} hiddenDigest={false} />);
        expect(host.querySelector('[role="switch"]')).toBeNull();
        expect(host.textContent).toContain('Копіювати посилання');
        const buttons =
            host.querySelectorAll<HTMLButtonElement>('fieldset button');
        expect(buttons).toHaveLength(2);
        await act(async () => {
            buttons[0].focus();
            buttons[0].dispatchEvent(
                new KeyboardEvent('keydown', {
                    key: 'ArrowRight',
                    bubbles: true,
                }),
            );
        });
        expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
        await act(async () => {
            window.dispatchEvent(new Event('resize'));
        });
        expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
        expect(document.activeElement).toBe(buttons[1]);
        expect(buttons[0].tabIndex).toBe(-1);
    });

    it('only offers a private link to share after a successful change to public visibility', async () => {
        const fetcher = vi.fn(async (_request: Request) =>
            Response.json({ private: false }),
        );
        vi.stubGlobal('fetch', fetcher);
        seedRecapPage(true);
        await mount(<Share {...share} owner hiddenDigest />);
        const control =
            host.querySelector<HTMLButtonElement>('[role="switch"]');
        expect(control?.getAttribute('aria-checked')).toBe('false');
        expect(host.textContent).not.toContain('Копіювати');
        expect(fetcher).not.toHaveBeenCalled();
        await act(async () => control?.click());
        expect(fetcher).toHaveBeenCalledTimes(1);
        const req = fetcher.mock.calls[0][0];
        expect(req.url).toBe(`${api}/digests/${RECAP_NAME}/privacy`);
        expect(req.method).toBe('POST');
        expect(await req.json()).toEqual({ private: false });
        expect(
            client.getQueryData(
                userProfileOptions({ path: { username } }).queryKey,
            )?.flags,
        ).toEqual([RECAP_NAME]);
        expect(
            client.getQueryData(recapPrivacyOptions(username).queryKey),
        ).toEqual({ private: false });
        expect(
            client.getQueryData(
                getDigestPrivacyQueryKey({ path: { name: RECAP_NAME } }),
            ),
        ).toEqual({ private: false });
        await mount(<Share {...share} owner hiddenDigest={false} />);
        expect(host.textContent).toContain('Копіювати посилання');
        expect(fetcher).toHaveBeenCalledTimes(1);
    });

    it('never changes visibility on card navigation or after the owner hides the recap', async () => {
        const fetcher = vi.fn(async (_request: Request) =>
            Response.json({ private: true }),
        );
        vi.stubGlobal('fetch', fetcher);
        const homeKey = recapPrivacyOptions('Reader').queryKey;
        client.setQueryData(homeKey, { private: false });
        await mount(
            <Share {...share} username="READER" owner hiddenDigest={false} />,
        );
        const control =
            host.querySelector<HTMLButtonElement>('[role="switch"]');
        expect(control?.getAttribute('aria-checked')).toBe('true');
        await act(async () =>
            host
                .querySelectorAll<HTMLButtonElement>('fieldset button')[1]
                .click(),
        );
        expect(fetcher).not.toHaveBeenCalled();
        await act(async () => control?.click());
        expect(fetcher).toHaveBeenCalledTimes(1);
        const req = fetcher.mock.calls[0][0];
        expect(req.method).toBe('POST');
        expect(await req.json()).toEqual({ private: true });
        expect(client.getQueryData(homeKey)).toEqual({ private: true });
        expect(
            client.getQueryData(recapPrivacyOptions(username).queryKey),
        ).toEqual({ private: true });
        await mount(<Share {...share} owner hiddenDigest />);
        expect(control?.getAttribute('aria-checked')).toBe('false');
        expect(host.textContent).not.toContain('Копіювати');
        expect(fetcher).toHaveBeenCalledTimes(1);
    });
});
