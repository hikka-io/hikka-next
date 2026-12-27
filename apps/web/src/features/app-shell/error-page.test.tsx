import { renderToStaticMarkup } from 'react-dom/server';

import { expect, it, vi } from 'vitest';

import ErrorPage from './error-page';

vi.mock('@/utils/navigation', () => ({
    useCurrentUrl: () => '/anime?page=4&sort=score',
}));

it('offers document navigation even before the error page hydrates', () => {
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(
        <ErrorPage error={new Error('Unexpected error')} reset={vi.fn()} />,
    );

    const [retry, home] = container.querySelectorAll('a');
    expect(retry.textContent).toBe('Оновити сторінку');
    expect(retry.getAttribute('href')).toBe('/anime?page=4&sort=score');
    expect(home.getAttribute('href')).toBe('/');
    expect(container.textContent).not.toContain('Unexpected error');
});
