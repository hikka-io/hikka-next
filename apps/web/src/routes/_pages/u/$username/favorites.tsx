import { createFileRoute } from '@tanstack/react-router';

import { serviceUserStatsOptions } from '@hikka/api';
import { favoritesSearchSchema } from '@hikka/core';

import { UserFavorites } from '@/features/users';
import {
    loadUserFavouritesTab,
    userFavouritesOptions,
} from '@/features/users/queries';
import { awaitOnServer } from '@/utils/api/loader-prefetch';
import { generateHeadMeta } from '@/utils/metadata';

export const Route = createFileRoute('/_pages/u/$username/favorites')({
    validateSearch: favoritesSearchSchema,
    loaderDeps: ({ search }) => ({ type: search.type }),
    loader: async ({ params, deps, context: { queryClient, apiClient } }) => {
        const { username } = params;
        const prefetchFavourites = async () => {
            const type =
                deps.type ??
                (await loadUserFavouritesTab(username, {
                    queryClient,
                    apiClient,
                }));

            await queryClient.prefetchInfiniteQuery(
                userFavouritesOptions(username, type, {}, apiClient),
            );
        };

        await awaitOnServer([
            queryClient.prefetchQuery(
                serviceUserStatsOptions({
                    path: { username },
                    client: apiClient,
                }),
            ),
            prefetchFavourites(),
        ]);
    },
    head: ({ params }) =>
        generateHeadMeta({ title: `Улюблене / ${params.username}` }),
    component: FavoritesPage,
});

function FavoritesPage() {
    const { type } = Route.useSearch();

    return (
        <div className="flex flex-col gap-12">
            <UserFavorites extended type={type} />
        </div>
    );
}
