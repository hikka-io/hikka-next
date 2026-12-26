import { createFileRoute } from '@tanstack/react-router';
import { zodValidator } from '@tanstack/zod-adapter';
import { z } from 'zod';

import { recapPath } from '@hikka/core';

import { RecapPage } from '@/features/recap';
import { loadRecap } from '@/features/recap/queries';
import { generateHeadMeta } from '@/utils/metadata';
import { getPublicSiteUrl, SITE_ORIGIN } from '@/utils/url';

export const Route = createFileRoute('/recap/2026/$username')({
    staticData: { forcedTheme: 'dark', immersive: true },
    headers: () => ({ 'Cache-Control': 'private, no-store' }),
    validateSearch: zodValidator(
        z.object({ comment: z.string().uuid().optional().catch(undefined) }),
    ),
    loader: ({ context, params }) => loadRecap(context, params.username),
    head: ({ params: { username }, loaderData }) => {
        const title = `Підсумки 2026 · @${username} — Hikka`;
        if (!loaderData) {
            return {
                meta: [{ title }, { name: 'robots', content: 'noindex' }],
            };
        }

        const stats = loaderData.stats.join(' · ');
        const handle = encodeURIComponent(username);
        return generateHeadMeta({
            title,
            description: `Рік, вишитий хрестиком. ${stats}.`,
            url: `${SITE_ORIGIN}${recapPath(handle)}`,
            image: `${getPublicSiteUrl()}/api/og/recap?username=${handle}&v=${loaderData.updated}`,
            imageAlt: `Вишитий хрестиком 2026 рік на Hikka. @${username} — ${stats}.`,
            imageWidth: 1200,
            imageHeight: 630,
            imageType: 'image/png',
            robots: { index: false },
        });
    },
    component: RecapRoute,
});

function RecapRoute() {
    const { username } = Route.useParams();
    const { comment } = Route.useSearch();
    return <RecapPage key={username} username={username} comment={comment} />;
}
