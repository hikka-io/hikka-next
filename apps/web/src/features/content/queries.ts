import type {
    InfiniteData,
    QueryKey,
    UseInfiniteQueryOptions,
} from '@tanstack/react-query';

import {
    API_LIMITS,
    animeCharactersInfiniteOptions,
    animeStaffInfiniteOptions,
    type Client,
    type CollectionContentTypeEnum,
    ContentTypeEnum,
    contentFranchiseOptions,
    followingHistoryOptions,
    type GetReadFollowingError,
    type GetReadFollowingResponse,
    type GetWatchFollowingError,
    type GetWatchFollowingResponse,
    getArticlesInfiniteOptions,
    getCollectionsInfiniteOptions,
    getReadFollowingInfiniteOptions,
    getWatchFollowingInfiniteOptions,
    type MainContentTypeEnum,
    mangaCharactersInfiniteOptions,
    novelCharactersInfiniteOptions,
    paginationPageParam,
    type RelatedContentTypeEnum,
    userHistoryInfiniteOptions,
} from '@hikka/api';
import {
    contentArticlesListArgs,
    contentCollectionsListArgs,
} from '@hikka/core';

export const FOLLOWING_PREVIEW_SIZE = 3;
export const FOLLOWING_SORT_SIZE = API_LIMITS.pageSize.max;
export const COLLECTIONS_PREVIEW_SIZE = 3;
export const ARTICLES_PREVIEW_SIZE = 3;
export const USER_TITLE_HISTORY_MAX_PAGES = 5;

const CONTENT_CHARACTERS = {
    [ContentTypeEnum.ANIME]: animeCharactersInfiniteOptions,
    [ContentTypeEnum.MANGA]: mangaCharactersInfiniteOptions,
    [ContentTypeEnum.NOVEL]: novelCharactersInfiniteOptions,
} satisfies Record<MainContentTypeEnum, unknown>;

export function contentRelatedFranchiseOptions(
    content_type: RelatedContentTypeEnum,
    slug: string,
    client?: Client,
) {
    return contentFranchiseOptions({ path: { slug, content_type }, client });
}

export function contentCharactersOptions(
    content_type: MainContentTypeEnum,
    slug: string,
    client?: Client,
) {
    // The three endpoints share one page type, so one options type covers them.
    const build = CONTENT_CHARACTERS[
        content_type
    ] as typeof animeCharactersInfiniteOptions;

    return {
        ...build({ path: { slug }, client }),
        ...paginationPageParam(),
    };
}

export function animeStaffOptions(slug: string, client?: Client) {
    return {
        ...animeStaffInfiniteOptions({ path: { slug }, client }),
        ...paginationPageParam(),
    };
}

type FollowingPage = GetWatchFollowingResponse | GetReadFollowingResponse;

type FollowingOptions = UseInfiniteQueryOptions<
    FollowingPage,
    GetWatchFollowingError | GetReadFollowingError,
    InfiniteData<FollowingPage>,
    QueryKey,
    number
>;

export function contentFollowingOptions(
    content_type: MainContentTypeEnum,
    slug: string,
    { preview = false, size }: { preview?: boolean; size?: number } = {},
    client?: Client,
): FollowingOptions {
    const resolvedSize = size ?? (preview ? FOLLOWING_PREVIEW_SIZE : undefined);
    const query =
        resolvedSize !== undefined ? { size: resolvedSize } : undefined;
    const options =
        content_type === ContentTypeEnum.ANIME
            ? getWatchFollowingInfiniteOptions({
                  path: { slug },
                  query,
                  client,
              })
            : getReadFollowingInfiniteOptions({
                  path: { slug, content_type },
                  query,
                  client,
              });

    return {
        ...(options as unknown as FollowingOptions),
        ...paginationPageParam(),
    };
}

export function contentFollowingHistoryOptions(client?: Client) {
    return followingHistoryOptions({
        query: { size: API_LIMITS.pageSize.max },
        client,
    });
}

export function userTitleHistoryOptions(username: string, client?: Client) {
    return {
        ...userHistoryInfiniteOptions({
            path: { username },
            query: { size: API_LIMITS.pageSize.max },
            client,
        }),
        ...paginationPageParam(),
    };
}

export function contentCollectionsOptions(
    content_type: CollectionContentTypeEnum,
    slug: string,
    { preview = false }: { preview?: boolean } = {},
    client?: Client,
) {
    return {
        ...getCollectionsInfiniteOptions({
            body: contentCollectionsListArgs(content_type, slug),
            query: preview ? { size: COLLECTIONS_PREVIEW_SIZE } : undefined,
            client,
        }),
        ...paginationPageParam(),
    };
}

export function contentArticlesOptions(
    content_type: MainContentTypeEnum,
    slug: string,
    { preview = false }: { preview?: boolean } = {},
    client?: Client,
) {
    return {
        ...getArticlesInfiniteOptions({
            body: contentArticlesListArgs(content_type, slug),
            query: preview ? { size: ARTICLES_PREVIEW_SIZE } : undefined,
            client,
        }),
        ...paginationPageParam(),
    };
}
