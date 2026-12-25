import {
    type Client,
    getDigestOptions,
    getUserDigestPrivacyOptions,
    userProfileOptions,
} from '@hikka/api';
import { nullOn404, RECAP_NAME } from '@hikka/core';

import { ensureOr404 } from '@/utils/api/ensure-or-404';
import type { LoaderContext } from '@/utils/api/loader-prefetch';

// Home uses the account's display casing, while a direct link may use any case.
export function recapDigestPath(username: string) {
    return { username: username.toLowerCase(), name: RECAP_NAME };
}

export function recapOptions(username: string, client?: Client) {
    return getDigestOptions({ path: recapDigestPath(username), client });
}

export function recapPrivacyOptions(username: string, client?: Client) {
    return nullOn404(
        getUserDigestPrivacyOptions({
            path: recapDigestPath(username),
            client,
        }),
    );
}

export async function loadRecap(
    { queryClient, apiClient }: LoaderContext,
    username: string,
) {
    await Promise.all([
        ensureOr404(() =>
            queryClient.ensureQueryData(recapOptions(username, apiClient)),
        ),
        queryClient.prefetchQuery(
            userProfileOptions({ path: { username }, client: apiClient }),
        ),
    ]);
}
