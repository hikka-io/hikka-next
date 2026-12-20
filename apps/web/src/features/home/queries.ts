import type { QueryClient } from '@tanstack/react-query';

import {
    type ArticlesListArgs,
    type Client,
    type FeedArgs,
    feedPageParam,
    followingHistoryInfiniteOptions,
    followStatsOptions,
    getArticlesInfiniteOptions,
    getCollectionsInfiniteOptions,
    getFeedInfiniteOptions,
    paginationPageParam,
    profileUiQueryKey,
    searchAnimeInfiniteOptions,
    type UiFeedWidget,
    type UserCustomizationResponse,
    userWatchListInfiniteOptions,
    WatchStatusEnum,
} from '@hikka/api';
import {
    ARTICLES_NEWEST_SORT,
    buildFeedArgs,
    DEFAULT_USER_UI,
    getCollectionsArgs,
    getOngoingsArgs,
    isFeedDisabled,
    mergePreferences,
} from '@hikka/core';

import { recapPrivacyOptions } from '@/features/recap/queries';
import { scheduleOptions } from '@/features/schedule/queries';
import type { LoaderContext } from '@/utils/api/loader-prefetch';
import { getSessionFromPagesCache } from '@/utils/auth';

import type { HomeCollectionsTab } from './types';

const HISTORY_PREVIEW_SIZE = 3;
export const COLLECTIONS_PREVIEW_SIZE = 3;
export const HOME_ARTICLES_SIZE = 3;
export const ONGOINGS_SIZE = 5;

export function homeOngoingsOptions(client?: Client) {
    return {
        ...searchAnimeInfiniteOptions({
            body: getOngoingsArgs(),
            query: { size: ONGOINGS_SIZE },
            client,
        }),
        ...paginationPageParam(),
    };
}

export function homeWatchingOptions(username: string, client?: Client) {
    return {
        ...userWatchListInfiniteOptions({
            path: { username },
            body: {
                watch_status: WatchStatusEnum.WATCHING,
                sort: ['watch_updated:desc'],
            },
            client,
        }),
        ...paginationPageParam(),
    };
}

export function homeScheduleOptions(onlyWatch: boolean, client?: Client) {
    return scheduleOptions({ only_watch: onlyWatch || undefined }, client);
}

export function homeFollowingHistoryOptions(client?: Client) {
    return {
        ...followingHistoryInfiniteOptions({
            query: { size: HISTORY_PREVIEW_SIZE },
            client,
        }),
        ...paginationPageParam(),
    };
}

export function homeArticlesOptions(body: ArticlesListArgs, client?: Client) {
    return {
        ...getArticlesInfiniteOptions({
            body,
            query: { size: HOME_ARTICLES_SIZE },
            client,
        }),
        ...paginationPageParam(),
    };
}

export function homeCollectionsOptions(
    tab: HomeCollectionsTab,
    username?: string,
    client?: Client,
) {
    return {
        ...getCollectionsInfiniteOptions({
            body: getCollectionsArgs(tab, username),
            query: { size: COLLECTIONS_PREVIEW_SIZE },
            client,
        }),
        ...paginationPageParam(),
    };
}

export function homeFeedOptions(feedArgs: FeedArgs, client?: Client) {
    return {
        ...getFeedInfiniteOptions({ body: feedArgs, client }),
        ...feedPageParam(),
    };
}

const cachedFeedSettings = (queryClient: QueryClient) =>
    mergePreferences(
        DEFAULT_USER_UI.preferences,
        queryClient.getQueryData<UserCustomizationResponse>(profileUiQueryKey())
            ?.preferences,
    ).feed ?? {};

/** The body the feed widget starts with, from the cached session and UI prefs; null when the widget skips the feed. */
export function initialFeedArgs(queryClient: QueryClient): FeedArgs | null {
    const feed = cachedFeedSettings(queryClient);
    const filters = getSessionFromPagesCache(queryClient) ? feed : {};

    if (isFeedDisabled(filters)) return null;

    return buildFeedArgs(filters, feed.only_followed ?? false);
}

/** Whether the home layout the session will render includes the widget; anonymous visitors get the default layout. */
export function feedHasWidget(
    queryClient: QueryClient,
    slug: UiFeedWidget['slug'],
): boolean {
    const feed = getSessionFromPagesCache(queryClient)
        ? cachedFeedSettings(queryClient)
        : DEFAULT_USER_UI.preferences.feed;

    return !!feed?.widgets?.some((widget) => widget.slug === slug);
}

export async function loadHomePage({ queryClient, apiClient }: LoaderContext) {
    const session = getSessionFromPagesCache(queryClient);
    const username = session?.username;
    const feedArgs = initialFeedArgs(queryClient);

    await Promise.all([
        username
            ? queryClient.prefetchInfiniteQuery(
                  homeWatchingOptions(username, apiClient),
              )
            : undefined,
        session
            ? queryClient.prefetchInfiniteQuery(
                  homeFollowingHistoryOptions(apiClient),
              )
            : undefined,
        username
            ? queryClient.prefetchQuery(
                  followStatsOptions({
                      path: { username },
                      client: apiClient,
                  }),
              )
            : undefined,
        username
            ? queryClient.prefetchQuery(
                  recapPrivacyOptions(username, apiClient),
              )
            : undefined,
        feedArgs
            ? queryClient.prefetchInfiniteQuery(
                  homeFeedOptions(feedArgs, apiClient),
              )
            : undefined,
        queryClient.prefetchInfiniteQuery(
            homeScheduleOptions(false, apiClient),
        ),
        queryClient.prefetchInfiniteQuery(homeOngoingsOptions(apiClient)),
        feedHasWidget(queryClient, 'articles')
            ? queryClient.prefetchInfiniteQuery(
                  homeArticlesOptions(
                      { sort: ARTICLES_NEWEST_SORT },
                      apiClient,
                  ),
              )
            : undefined,
    ]);
}
