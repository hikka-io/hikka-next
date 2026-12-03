import type { Descendant, Value } from 'platejs';

import { getYouTubeUrl } from '@/utils/youtube';

import type { CharacterMediaArgs } from '../types';

const getBlock = (id: string) =>
    document.querySelector<HTMLElement>(`[data-editor-block="${id}"]`);

// The first match wins, whatever the order in the document is
const FOCUSABLE = [
    '[data-block-focus]',
    'input:not([type=file])',
    '[contenteditable=true]',
    'button',
];

const getFocusTarget = (block: HTMLElement | null) => {
    for (const selector of FOCUSABLE) {
        const target = block?.querySelector<HTMLElement>(selector);

        if (target) return target;
    }
};

/**
 * Scroll to the block and focus its first field. Blocks are added on the next
 * render and modals return the focus when they close, hence the delay.
 */
export const focusBlock = (id: string, delay = 50) => {
    setTimeout(() => {
        const block = getBlock(id);

        block?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        getFocusTarget(block)?.focus({ preventScroll: true });
    }, delay);
};

const collectUrls = (nodes: Descendant[], type: string): string[] =>
    nodes.flatMap((node) => {
        if (!('children' in node)) return [];

        const urls = collectUrls(node.children as Descendant[], type);

        return node.type === type ? [String(node.url), ...urls] : urls;
    });

/** Unique media of each type: limits include the ones in the description. */
export const getMediaUsage = (
    media: CharacterMediaArgs[],
    article: Value = [],
) => {
    const images = new Set(collectUrls(article, 'image'));
    const videos = new Set(
        collectUrls(article, 'video').map((url) => getYouTubeUrl(url) ?? url),
    );

    for (const { url } of media) {
        const videoUrl = getYouTubeUrl(url);

        if (videoUrl) videos.add(videoUrl);
        else images.add(url);
    }

    return { images: images.size, videos: videos.size };
};
