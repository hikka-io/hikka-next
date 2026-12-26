import type { ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it, vi } from 'vitest';

import ContentRefChip from './content-ref-chip';

vi.mock('@/utils/navigation', () => ({
    Link: ({ to, ...props }: ComponentProps<'a'> & { to: string }) => (
        <a href={to} {...props} />
    ),
}));

const render = (props: ComponentProps<typeof ContentRefChip>) => {
    const host = document.createElement('div');
    host.innerHTML = renderToStaticMarkup(<ContentRefChip {...props} />);
    const link = host.querySelector('a');
    return [link?.getAttribute('href'), link?.textContent];
};

describe('ContentRefChip', () => {
    it('links to the page of the content under its type name', () => {
        expect(
            render({ contentType: 'anime', slug: 'one', title: 'Перше' }),
        ).toEqual(['/anime/one', 'ПершеАніме']);
    });

    it('lets a recap replace both the page and the type name', () => {
        expect(
            render({
                contentType: 'container',
                slug: 'container-id',
                title: '@Reader',
                typeLabel: 'Підсумки 2026',
                to: '/recap/2026/Reader',
            }),
        ).toEqual(['/recap/2026/Reader', '@ReaderПідсумки 2026']);
    });
});
