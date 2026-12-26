import { createFileRoute } from '@tanstack/react-router';
import { zodValidator } from '@tanstack/zod-adapter';
import { z } from 'zod';

import { RecapPage } from '@/features/recap';
import { loadRecap } from '@/features/recap/queries';

export const Route = createFileRoute('/recap/2026/$username')({
    staticData: { forcedTheme: 'dark', immersive: true },
    headers: () => ({ 'Cache-Control': 'private, no-store' }),
    validateSearch: zodValidator(
        z.object({ comment: z.string().uuid().optional().catch(undefined) }),
    ),
    loader: ({ context, params }) => loadRecap(context, params.username),
    head: ({ params }) => ({
        meta: [
            { title: `Підсумки 2026 · @${params.username} — Hikka` },
            { name: 'robots', content: 'noindex' },
        ],
    }),
    component: RecapRoute,
});

function RecapRoute() {
    const { username } = Route.useParams();
    const { comment } = Route.useSearch();
    return <RecapPage key={username} username={username} comment={comment} />;
}
