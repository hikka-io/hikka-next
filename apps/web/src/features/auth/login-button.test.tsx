import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it, vi } from 'vitest';

import LoginButton from './login-button';

vi.mock('@/utils/navigation', () => ({
    Link: ({
        search,
        children,
    }: {
        search: { callbackUrl: string };
        children?: ReactNode;
    }) => <a href={search.callbackUrl}>{children}</a>,
    useCurrentUrl: () => '/recap/2026/reader',
}));

describe('LoginButton', () => {
    it.each([
        [undefined, '/recap/2026/reader'],
        ['discussion', '/recap/2026/reader#discussion'],
    ])('returns to section %s after logging in', (returnTo, href) => {
        expect(
            renderToStaticMarkup(<LoginButton returnTo={returnTo} />),
        ).toContain(`href="${href}"`);
    });
});
