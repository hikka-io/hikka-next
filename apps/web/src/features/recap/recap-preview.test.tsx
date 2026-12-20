import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { configureBrowserClient } from '@hikka/api';

import { recapOptions, recapPrivacyOptions } from './queries';
import RecapPreview from './recap-preview';

const session = vi.hoisted(() => ({
    user: undefined as { username: string } | undefined,
}));
vi.mock('@/services/session', () => ({ useSession: () => session }));
vi.mock('@/utils/navigation', () => ({
    Link: ({ to, children }: { to: string; children: ReactNode }) => (
        <a href={to}>{children}</a>
    ),
}));

const username = 'Reader';

beforeEach(() => {
    configureBrowserClient({ baseUrl: 'https://api.example.test' });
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
        client.getQueryState(recapOptions(username).queryKey),
    ).toBeUndefined();
    client.clear();
    return html;
}

describe('recap visibility', () => {
    it('keeps the banner personal even if a public profile is cached', () => {
        expect(render('home', false)).toBe('');
        session.user = { username: 'other' };
        expect(render('home', false)).toBe('');
        session.user = { username: 'reader' };
        expect(render('home', false)).toContain('href="/recap/2026/Reader"');
    });

    it('shows a private link on both pages only to the owner', () => {
        expect(render('profile', true)).toBe('');
        session.user = { username: 'other' };
        expect(render('profile', true)).toBe('');
        session.user = { username: 'reader' };
        for (const placement of ['home', 'profile'] as const) {
            const html = render(placement, true);
            expect(html).toContain('Лише для тебе');
            expect(html).toContain('href="/recap/2026/Reader"');
            expect(html).not.toContain('canvas');
        }
    });

    it('hides both links without confirmed availability', () => {
        session.user = { username: 'reader' };
        expect(render('profile')).toBe('');
        expect(render('home')).toBe('');
    });

    it('links public profiles for signed-out visitors', () => {
        expect(render('profile', false)).toContain('href="/recap/2026/Reader"');
    });
});
