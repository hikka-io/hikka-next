import { describe, expect, it } from 'vitest';

import { recapReference } from './recap';

const preview = {
    slug: '696a3fcf-58c4-4ac8-be63-ad03a17d8dae',
    title: 'Підсумки 2026 року / Reader',
    container_type: 'year_summary',
    container_data: { username: 'Reader', year: 2026 },
};

describe('recapReference', () => {
    it('names the recap by its owner and links to it', () => {
        expect(recapReference(preview)).toEqual({
            title: '@Reader',
            typeLabel: 'Підсумки 2026',
            to: '/recap/2026/Reader',
        });
    });

    it.each([
        ['other content', { slug: 'anime', title: 'Аніме' }],
        ['a container of another kind', { ...preview, container_type: 'poll' }],
        [
            'a year without a page',
            { ...preview, container_data: { username: 'Reader', year: 2027 } },
        ],
        ['an unnamed owner', { ...preview, container_data: { year: 2026 } }],
        ['a preview that is not generated yet', {}],
        ['no preview', null],
    ])('leaves %s to its own title and page', (_, value) => {
        expect(recapReference(value)).toBeUndefined();
    });
});
