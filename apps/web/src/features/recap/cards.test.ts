import { afterEach, describe, expect, it, vi } from 'vitest';

import { type Card, recapCards } from './card-list';
import { drawCard } from './cards';
import { recapSchema } from './types';

vi.mock('./cloth', () => ({ field: vi.fn(), stitch: vi.fn() }));

afterEach(() => vi.unstubAllGlobals());

const updated = 1797804000;
const username = 'a_long_profile_name_for_the_card';

// Deliberately wide glyphs expose a clipped number even without browser fonts.
async function render(
    card: Card,
    fields: Record<string, unknown>,
    { thumbnail, preview }: { thumbnail?: boolean; preview?: boolean } = {},
) {
    vi.stubGlobal('document', { fonts: { ready: Promise.resolve() } });
    const sources: string[] = [];
    vi.stubGlobal(
        'Image',
        class {
            src = '';
            async decode() {
                sources.push(this.src);
            }
        },
    );
    const text: string[] = [];
    const images: string[] = [];
    const ctx = {
        font: '',
        measureText(value: string) {
            const size = Number(this.font.match(/([\d.]+)px/)?.[1]);
            return { width: Array.from(value).length * size * 0.78 };
        },
        fillText(value: string) {
            text.push(value);
        },
        drawImage(image: HTMLImageElement) {
            images.push(image.src);
        },
        save() {},
        restore() {},
        translate() {},
        rotate() {},
        scale: vi.fn(),
        fillRect() {},
        beginPath() {},
        roundRect() {},
        clip() {},
        setLineDash() {},
        moveTo() {},
        lineTo() {},
        arc() {},
        fill() {},
        stroke() {},
    };
    const canvas = { getContext: () => ctx } as unknown as HTMLCanvasElement;
    const data = recapSchema.parse({
        version: 2,
        status: { anime: { completed: 10 } },
        ...fields,
    });
    await drawCard(canvas, card, data, username, {
        owner: false,
        updated,
        upvote: 'data:image/svg+xml,upvote',
        thumbnail,
        preview,
    });
    expect(text).toContain(`@${username}`);
    expect(text.join('')).not.toContain('…');
    return { text, images, sources, canvas, scale: ctx.scale };
}

describe('recap PNGs', () => {
    it('never paints stale artwork after a profile or card switch', async () => {
        vi.stubGlobal('document', { fonts: { ready: Promise.resolve() } });
        vi.stubGlobal(
            'Image',
            class {
                async decode() {}
            },
        );
        const controller = new AbortController();
        const getContext = vi.fn();
        const pending = drawCard(
            { getContext } as unknown as HTMLCanvasElement,
            'summary',
            recapSchema.parse({ version: 2, status: {} }),
            username,
            { owner: false, updated, signal: controller.signal },
        );
        controller.abort();
        await pending;
        expect(getContext).not.toHaveBeenCalled();
    });

    it('scales thumbnails without changing the artwork or export dimensions', async () => {
        for (const card of ['summary', 'scores'] as const) {
            const fields = { scores: { points: [[5, 7]], compared: 1 } };
            const full = await render(card, fields);
            const mini = await render(card, fields, { thumbnail: true });
            expect(full.canvas.width).toBe(1080);
            expect(full.canvas.height).toBe(card === 'scores' ? 1350 : 1920);
            expect(mini.canvas.width).toBe(216);
            expect(mini.canvas.height).toBe(full.canvas.height / 5);
            expect(mini.scale).toHaveBeenCalledWith(0.2, 0.2);
            expect(mini.text).toEqual(full.text);
        }
    });

    it('uses only inline artwork in the gallery and preserves poster downloads in the story', async () => {
        const title = {
            content_type: 'anime',
            slug: 'test',
            title_ua: 'Тайтл',
            image: 'https://cdn.hikka.io/content/anime/test.jpg',
        };
        const fields = {
            title_of_year: {
                title,
                score: 10,
                native: false,
                community: 7,
                completed_at: updated,
                tens: 1,
            },
            community: {
                comment: {
                    content: title,
                    text: 'Гарна історія',
                    votes: 3,
                    replies: 0,
                    created: updated,
                },
            },
        };
        for (const card of ['summary', 'comment'] as const) {
            for (const thumbnail of [true, false]) {
                const gallery = await render(card, fields, {
                    thumbnail,
                    preview: true,
                });
                expect(gallery.sources).toHaveLength(2);
                expect(
                    gallery.sources.every((src) =>
                        src.startsWith('data:image/'),
                    ),
                ).toBe(true);
                expect(gallery.text).toContain('Тайтл');
            }
            const story = await render(card, fields);
            expect(story.images).toContain(
                '/api/recap-poster?path=%2Fcontent%2Fanime%2Ftest.jpg',
            );
        }
    });

    it('uses the same eligible chapters for profiles and sharing', () => {
        const data = recapSchema.parse({ version: 2, status: {} });
        expect(recapCards(data)).toEqual(['summary']);
        const community = {
            comment: {
                text: 'Враження',
                votes: 3,
                replies: 2,
                created: 1767225600,
            },
        };
        expect(recapCards({ ...data, community })).toEqual(['summary']);
        expect(
            recapCards(
                recapSchema.parse({
                    version: 2,
                    status: {},
                    community: { ...community, follows: { new: 3, mutual: 1 } },
                    activity: { days: Array(365).fill(0) },
                    scores: { points: [[5, 7]], compared: 1 },
                    persona: {
                        type: 'voice',
                        suffix: null,
                        badges: [],
                        rarity: 0.03,
                        traits: [{ key: 'voice', value: 10, percentile: 0.8 }],
                    },
                }),
            ),
        ).toEqual(['summary', 'persona', 'year', 'comment', 'scores']);
    });

    it('keeps the complete counts separate from score labels', async () => {
        const { text } = await render('scores', {
            scores: {
                points: [
                    ...Array(103).fill([5, 7]),
                    ...Array(148).fill([9, 7]),
                    [7, 7],
                    [7, null],
                ],
            },
        });
        expect(text).toEqual(
            expect.arrayContaining([
                '103',
                'Нижче за середню',
                '148',
                'Вище за середню',
            ]),
        );
    });

    it('wraps the complete winning title and the ranked titles', async () => {
        const title = {
            content_type: 'anime',
            slug: 'long-title',
            title_ua:
                'Дуже довга назва тайтлу з підзаголовком і номером сезону',
        };
        const card = {
            title,
            native: false,
            community: 7,
            completed_at: updated,
        };
        const { text } = await render('summary', {
            title_of_year: { ...card, score: 9, tens: 0 },
            scores: { points: [{ ...card, user: 9 }] },
        });
        expect(text.join(' ').split(title.title_ua)).toHaveLength(3);
    });

    it('draws the upvote icon and fits the whole comment, including unspaced words', async () => {
        const comment = {
            text: 'Це довгий коментар до тайтлу. '.repeat(32) + 'あ'.repeat(60),
            votes: 9,
            replies: 2,
            created: updated,
        };
        const { text, images } = await render('comment', {
            community: { comment },
        });
        expect(images).toContain('data:image/svg+xml,upvote');
        expect(text).toContain('9');
        expect(text).toContain('2 відповіді');
        expect(text.join('').replaceAll(' ', '')).toContain(
            comment.text.replaceAll(' ', ''),
        );
    });

    it('shows every extra award by name', async () => {
        const badges = ['maker', 'voice', 'gems', 'critic', 'breadth'];
        const { text } = await render('persona', {
            persona: {
                type: 'night',
                suffix: 'marathon',
                badges,
                rarity: 0.01,
                traits: ['night', 'marathon', ...badges].map((key) => ({
                    key,
                    percentile: 0.96,
                    value: 1,
                })),
            },
        });
        expect(text).toEqual(
            expect.arrayContaining([
                'Майстер правок',
                'Голос спільноти',
                'Шукач перлин',
                'Щедрий критик',
                'Дослідник жанрів',
            ]),
        );
    });
});
