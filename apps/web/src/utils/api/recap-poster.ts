import { imgproxyTransformer } from '@/utils/imgproxy';

// The CDN does not grant canvas read access. Only serve resized public
// catalogue images, with no credentials, redirects, or arbitrary origins.
export async function recapPoster({ request }: { request: Request }) {
    const path = new URL(request.url).searchParams.get('path');
    if (
        !path ||
        path.length > 400 ||
        !/^\/content\/(anime|manga|novel)\/[\w-]+\/[\w-]+\.(?:jpg|jpeg|png|webp)$/i.test(
            path,
        )
    ) {
        return new Response(null, { status: 404 });
    }
    const src = imgproxyTransformer(
        `https://cdn.hikka.io${path}`,
        { width: 400, height: 572 },
        false,
        'fill',
    );
    const response = await fetch(src, {
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
    }).catch(() => null);
    const type = response?.headers.get('content-type');
    if (!response?.ok || !type || !/^image\/(jpeg|webp|png|avif)$/.test(type)) {
        return new Response(null, { status: 404 });
    }
    return new Response(response.body, {
        headers: {
            'Content-Type': type,
            'Cache-Control': 'public, max-age=86400',
            'X-Content-Type-Options': 'nosniff',
        },
    });
}
