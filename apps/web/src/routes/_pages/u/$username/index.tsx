import { createFileRoute } from '@tanstack/react-router';

import {
    serviceUserActivityOptions,
    serviceUserStatsOptions,
    userWatchStatsOptions,
} from '@hikka/api';

import { RecapPreview } from '@/features/recap';
import { recapPrivacyOptions } from '@/features/recap/queries';
import {
    UserActivity,
    UserArticles,
    UserCollections,
    UserFavorites,
    UserHistory,
    UserListStats,
} from '@/features/users';
import {
    loadUserFavouritesTab,
    userArticlesPreviewOptions,
    userFavouritesOptions,
    userHistoryPreviewOptions,
} from '@/features/users/queries';

export const Route = createFileRoute('/_pages/u/$username/')({
    loader: async ({ params, context: { queryClient, apiClient } }) => {
        const { username } = params;
        const path = { username };

        await Promise.all([
            queryClient.prefetchQuery(recapPrivacyOptions(username, apiClient)),
            queryClient.prefetchQuery(
                userWatchStatsOptions({ path, client: apiClient }),
            ),
            queryClient.prefetchQuery(
                serviceUserStatsOptions({ path, client: apiClient }),
            ),
            queryClient.prefetchQuery(
                serviceUserActivityOptions({ path, client: apiClient }),
            ),
            loadUserFavouritesTab(username, { queryClient, apiClient }).then(
                (type) =>
                    queryClient.prefetchInfiniteQuery(
                        userFavouritesOptions(
                            username,
                            type,
                            { preview: true },
                            apiClient,
                        ),
                    ),
            ),
            queryClient.prefetchInfiniteQuery(
                userHistoryPreviewOptions(username, apiClient),
            ),
            queryClient.prefetchInfiniteQuery(
                userArticlesPreviewOptions(username, apiClient),
            ),
        ]);
    },
    component: UserPage,
});

function UserPage() {
    const { username } = Route.useParams();
    return (
        <div className="group/profile grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_25%]">
            <div
                className="contents lg:flex lg:flex-col lg:gap-8 lg:group-has-[#profile-recap]/profile:contents"
                id="profile-left-side"
            >
                <div className="order-1 grid grid-cols-1 gap-8 md:grid-cols-2 lg:order-0">
                    <UserListStats />
                    <UserActivity />
                </div>
                <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-8">
                    <div className="order-3 lg:order-0">
                        <UserFavorites key={username} />
                    </div>
                    <div className="order-4 lg:order-0">
                        <UserArticles />
                    </div>
                </div>
            </div>
            <div
                className="order-2 contents gap-8 md:max-lg:grid-cols-2 md:max-lg:has-[#profile-recap]:grid lg:order-0 lg:flex lg:flex-col lg:has-[#profile-recap]:contents"
                id="profile-right-side"
            >
                <RecapPreview username={username} placement="profile" />
                <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-8">
                    <div className="order-2 lg:order-0">
                        <UserHistory />
                    </div>
                    <div className="order-2 md:max-lg:col-span-full lg:order-0">
                        <UserCollections />
                    </div>
                </div>
            </div>
        </div>
    );
}
