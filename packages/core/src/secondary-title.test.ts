import { describe, expect, it } from 'vitest';

import { getSecondaryTitle } from './secondary-title';

const ANIME = {
    title_ua: 'Проводжальниця Фрірен',
    title_en: "Frieren: Beyond Journey's End",
    title_ja: 'Sousou no Frieren',
};

describe('getSecondaryTitle', () => {
    it('defaults to the original title', () => {
        expect(getSecondaryTitle(ANIME, ANIME.title_ua)).toBe(ANIME.title_ja);
    });

    it('uses the preferred language', () => {
        expect(getSecondaryTitle(ANIME, ANIME.title_ua, 'title_en')).toBe(
            ANIME.title_en,
        );
    });

    it('reads title_original for manga and novels', () => {
        expect(
            getSecondaryTitle(
                { title_ua: 'Берсерк', title_original: 'Berserk' },
                'Берсерк',
            ),
        ).toBe('Berserk');
    });

    it('falls back to the next language when the preferred one is missing', () => {
        expect(
            getSecondaryTitle(
                { ...ANIME, title_en: null },
                ANIME.title_ua,
                'title_en',
            ),
        ).toBe(ANIME.title_ja);
        expect(
            getSecondaryTitle(
                { ...ANIME, title_ja: '  ', title_en: null },
                'Sousou no Frieren',
                'title_ja',
            ),
        ).toBe(ANIME.title_ua);
    });

    it('skips titles that repeat the main one', () => {
        expect(getSecondaryTitle(ANIME, ANIME.title_en, 'title_en')).toBe(
            ANIME.title_ja,
        );
        expect(
            getSecondaryTitle(
                { title_ua: 'Naruto', title_en: 'naruto', title_ja: 'Naruto' },
                'Naruto',
            ),
        ).toBeNull();
    });

    it('returns null without content or titles', () => {
        expect(getSecondaryTitle(null, '')).toBeNull();
        expect(getSecondaryTitle({}, 'Назва')).toBeNull();
    });
});
