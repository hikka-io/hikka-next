import { createFileRoute, notFound, redirect } from '@tanstack/react-router';

import { getSessionFromPagesCache } from '@/utils/auth';

const redirectOptions = {
    replace: true,
    headers: { 'Cache-Control': 'private, no-store' },
};

export const Route = createFileRoute('/_pages/recap/2026')({
    beforeLoad: ({ context: { queryClient } }) => {
        const session = getSessionFromPagesCache(queryClient);

        if (!session) {
            throw redirect({
                ...redirectOptions,
                to: '/login',
                search: { callbackUrl: '/recap/2026' },
            });
        }

        if (!session.username) throw notFound();

        throw redirect({
            ...redirectOptions,
            to: '/recap/2026/$username',
            params: { username: session.username },
        });
    },
});
