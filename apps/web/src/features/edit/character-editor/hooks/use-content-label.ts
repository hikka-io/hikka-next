import { useQuery } from '@tanstack/react-query';

import {
    animeSlugOptions,
    characterInfoOptions,
    mangaInfoOptions,
    novelInfoOptions,
} from '@hikka/api';

import { useTitle } from '@/features/auth/hooks/use-title';

export type LabelContentType = 'anime' | 'manga' | 'novel' | 'character';

/** Title and image of the content known only by its slug. */
export const useContentLabel = (
    slug: string,
    content_type: LabelContentType,
) => {
    const path = { slug };
    const anime = useQuery({
        ...animeSlugOptions({ path }),
        enabled: content_type === 'anime',
    });
    const manga = useQuery({
        ...mangaInfoOptions({ path }),
        enabled: content_type === 'manga',
    });
    const novel = useQuery({
        ...novelInfoOptions({ path }),
        enabled: content_type === 'novel',
    });
    const character = useQuery({
        ...characterInfoOptions({ path }),
        enabled: content_type === 'character',
    });

    const queries = { anime, manga, novel, character };
    const content = queries[content_type].data;
    const title = useTitle(content as Parameters<typeof useTitle>[0]);
    const prefix = content_type === 'character' ? 'characters' : content_type;

    return {
        href: `/${prefix}/${slug}`,
        image: content?.image ?? '',
        title: title || slug,
    };
};
