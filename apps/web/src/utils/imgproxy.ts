import type { Operations } from '@unpic/core/base';

const IMGPROXY_URL = import.meta.env.VITE_IMGPROXY_URL;

// Set only in the local development, where uploads aren't sent to the CDN
const LOCAL_CDN_URL = import.meta.env.VITE_LOCAL_CDN_URL;

const CDN_UPLOADS = 'https://cdn.hikka.io/uploads/';

const ALLOWED_SOURCES = ['cdn.hikka.io'];

function isAllowedSource(url: string): boolean {
    try {
        const parsed = new URL(url);
        return ALLOWED_SOURCES.some((domain) => parsed.hostname === domain);
    } catch {
        return false;
    }
}

/** Address the uploaded image can be loaded from. */
export function getImageUrl(url: string): string {
    if (!LOCAL_CDN_URL || !url.startsWith(CDN_UPLOADS)) {
        return url;
    }

    return url.replace('https://cdn.hikka.io', LOCAL_CDN_URL);
}

function buildProcessingOptions(operations: Operations): string {
    const parts: string[] = [];

    const width =
        operations.width != null ? Math.round(Number(operations.width)) : 0;
    const height =
        operations.height != null ? Math.round(Number(operations.height)) : 0;

    if (width > 0 || height > 0) {
        parts.push(`rs:fit:${width}:${height}:0:0`);
    }

    return parts.join('/');
}

export function imgproxyTransformer(
    src: string | URL,
    operations: Operations,
    skip?: boolean,
): string {
    const sourceUrl = getImageUrl(
        typeof src === 'string' ? src : src.toString(),
    );

    if (skip || !IMGPROXY_URL || !isAllowedSource(sourceUrl)) {
        return sourceUrl;
    }

    const processingOptions = buildProcessingOptions(operations);

    if (!processingOptions) {
        return `${IMGPROXY_URL}/insecure/plain/${sourceUrl}`;
    }

    return `${IMGPROXY_URL}/insecure/${processingOptions}/plain/${sourceUrl}`;
}
