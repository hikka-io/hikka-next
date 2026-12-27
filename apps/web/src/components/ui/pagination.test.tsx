import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it, vi } from 'vitest';

import { StickyPagination } from './pagination';

function renderPagination(page: number, pages: number) {
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(
        <StickyPagination page={page} pages={pages} setPage={vi.fn()} />,
    );
    return container;
}

describe('sticky pagination', () => {
    it.each([
        [1, [1, 2, 3, 4, 5, 20]],
        [4, [1, 2, 3, 4, 5, 20]],
        [5, [1, 4, 5, 6, 20]],
        [16, [1, 15, 16, 17, 20]],
        [17, [1, 16, 17, 18, 19, 20]],
        [20, [1, 16, 17, 18, 19, 20]],
    ] as const)(
        'keeps the nearest pages and jump input on page %i',
        (page, expected) => {
            const container = renderPagination(page, 20);
            const buttons = Array.from(container.querySelectorAll('button'));
            expect(
                buttons
                    .slice(1, -1)
                    .map((button) => Number(button.textContent)),
            ).toEqual(expected);
            expect(buttons[0].disabled).toBe(page === 1);
            expect(buttons.at(-1)?.disabled).toBe(page === 20);
            expect(
                container.querySelector('[aria-current="page"]')?.textContent,
            ).toBe(String(page));
            expect(container.querySelector('input')?.inputMode).toBe('numeric');
        },
    );

    it('shows all seven pages without a gap and hides single-page navigation', () => {
        const container = renderPagination(4, 7);
        expect(container.querySelector('nav')?.textContent).toBe('1234567');
        expect(container.querySelector('input')).toBeNull();
        expect(renderPagination(1, 1).childElementCount).toBe(0);
    });
});
