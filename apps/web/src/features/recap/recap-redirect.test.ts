import { QueryClient } from '@tanstack/react-query';
import { isRedirect } from '@tanstack/react-router';
import { describe, expect, it } from 'vitest';

import { profileQueryKey } from '@hikka/api';

import { Route } from '../../routes/_pages/recap/2026';

function openRecap(username?: string | null) {
    const queryClient = new QueryClient();
    if (username !== undefined) {
        queryClient.setQueryData(profileQueryKey(), { username, flags: [] });
    }

    const beforeLoad = Route.options.beforeLoad as (ctx: unknown) => never;
    try {
        beforeLoad({ context: { queryClient } });
    } catch (error) {
        if (isRedirect(error)) return error.options;
        throw error;
    }
}

describe('/recap/2026', () => {
    it('opens the signed-in user’s own recap even when it is private', () => {
        expect(openRecap('Reader')).toMatchObject({
            to: '/recap/2026/$username',
            params: { username: 'Reader' },
            replace: true,
            headers: { 'Cache-Control': 'private, no-store' },
        });
    });

    it('sends guests back to the shortcut after login', () => {
        expect(openRecap()).toMatchObject({
            to: '/login',
            search: { callbackUrl: '/recap/2026' },
        });
    });

    it('does not build a recap URL without a username', () => {
        expect(() => openRecap(null)).toThrow(
            expect.objectContaining({ isNotFound: true }),
        );
    });
});
