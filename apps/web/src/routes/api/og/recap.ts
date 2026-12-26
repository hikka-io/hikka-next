import { ImageResponse } from '@takumi-rs/image-response';
import { createFileRoute } from '@tanstack/react-router';

import { getDigest, HikkaApiError } from '@hikka/api';
import { usernameSchema } from '@hikka/core';

import { renderRecapOgBackground, renderRecapOgCard } from '@/features/recap';
import { publicRecapPreview, recapDigestPath } from '@/features/recap/queries';
import { createServerHikkaClient } from '@/utils/api/server-client';

const imageOptions = { width: 1200, height: 630, format: 'png' } as const;
const headers = {
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex',
};

export const Route = createFileRoute('/api/og/recap')({
    server: { handlers: { GET: recapImage } },
});

// Only share the fixed embroidery. Recheck the digest for every request.
let background: Promise<string> | undefined;
async function renderBackground() {
    const image = new ImageResponse(renderRecapOgBackground(), imageOptions);
    const data = Buffer.from(await image.arrayBuffer());
    return `data:image/png;base64,${data.toString('base64')}`;
}

async function recapImage({ request }: { request: Request }) {
    const username = new URL(request.url).searchParams.get('username');
    if (!username || !usernameSchema.safeParse(username).success) {
        return new Response(null, { status: 400, headers });
    }

    // An old image URL must stop working when the owner hides the recap,
    // even if the request comes from the owner's signed-in browser.
    try {
        const { data } = await getDigest({
            client: createServerHikkaClient(),
            path: recapDigestPath(username),
            signal: AbortSignal.timeout(5000),
            throwOnError: true,
        });
        const preview = await publicRecapPreview(data);
        if (!preview) return new Response(null, { status: 404, headers });

        background ??= renderBackground().catch((error) => {
            background = undefined;
            throw error;
        });
        return new ImageResponse(
            renderRecapOgCard(username, preview.stats, await background),
            { ...imageOptions, headers },
        );
    } catch (error) {
        const missing =
            error instanceof HikkaApiError &&
            [401, 403, 404].includes(error.status);
        return new Response(null, { status: missing ? 404 : 502, headers });
    }
}
