import type {
    QueryClient,
    QueryClientConfig,
    QueryObserverOptions,
} from '@tanstack/react-query';

import type { QueryId } from '@hikka/core';

type TierOptions = Pick<
    QueryObserverOptions,
    'staleTime' | 'refetchOnWindowFocus'
>;

type QueryDefaultTier = {
    ids: readonly QueryId[];
    options: TierOptions;
};

export const QUERY_CLIENT_DEFAULTS = {
    staleTime: 60 * 1000,
    gcTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
} as const satisfies NonNullable<
    QueryClientConfig['defaultOptions']
>['queries'];

export const QUERY_DEFAULT_TIERS = [
    {
        ids: ['genres', 'providerUrl', 'searchCompanies'],
        options: { staleTime: Infinity },
    },
    {
        ids: [
            'animeSlug',
            'mangaInfo',
            'novelInfo',
            'characterInfo',
            'personInfo',
            'contentFranchise',
            'animeCharacters',
            'mangaCharacters',
            'novelCharacters',
            'animeStaff',
            'characterAnime',
            'characterManga',
            'characterNovel',
            'characterVoices',
            'personAnime',
            'personManga',
            'personNovel',
            'personVoices',
        ],
        options: { staleTime: 10 * 60 * 1000 },
    },
    {
        ids: ['unseenNotificationsCount'],
        options: { staleTime: 30 * 1000, refetchOnWindowFocus: true },
    },
    {
        // Grouped notifications page by offset, which drifts as groups gain members; a
        // refetch realigns the loaded pages.
        ids: ['getFeed', 'notificationGroups'],
        options: { refetchOnWindowFocus: true },
    },
    {
        // The owner can hide a recap at any moment.
        ids: ['getDigest'],
        options: { staleTime: 10 * 1000, refetchOnWindowFocus: true },
    },
] as const satisfies readonly QueryDefaultTier[];

// Generated keys are `[{ _id, baseUrl, ... }]`; `setQueryDefaults` matches `[{ _id }]` against them partially.
export function applyQueryDefaults(queryClient: QueryClient): void {
    for (const { ids, options } of QUERY_DEFAULT_TIERS) {
        for (const id of ids) {
            queryClient.setQueryDefaults([{ _id: id }], options);
        }
    }
}
