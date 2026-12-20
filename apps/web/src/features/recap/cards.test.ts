import { afterEach, describe, expect, it, vi } from 'vitest';

import { type Card, drawCard } from './cards';
import { recapSchema } from './types';

vi.mock('./cloth', () => ({ field: vi.fn(), stitch: vi.fn() }));

afterEach(() => vi.unstubAllGlobals());

const updated = 1797804000;
const username = 'a_long_profile_name_for_the_card';

// Deliberately wide glyphs expose a clipped number even without browser fonts.
async function render(card: Card, fields: Record<string, unknown>) {
    vi.stubGlobal('document', { fonts: { ready: Promise.resolve() } });
    vi.stubGlobal(
        'Image',
        class {
            async decode() {}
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
        fillRect() {},
        beginPath() {},
        roundRect() {},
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
        upvote: 'upvote.svg',
    });
    expect(text).toContain(`@${username}`);
    expect(text.join('')).not.toContain('…');
    return { text, images };
}

describe('recap PNGs', () => {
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
        expect(images).toContain('upvote.svg');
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
