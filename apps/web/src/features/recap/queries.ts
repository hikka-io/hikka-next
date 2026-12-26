import {
    type Client,
    getDigestOptions,
    getUserDigestPrivacyOptions,
    HikkaApiError,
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

/** A failed refresh keeps the recap on screen, unless it was hidden or removed. */
export function isRecapUnavailable(error: unknown, hasData: boolean) {
    return (
        !!error &&
        (!hasData || (error instanceof HikkaApiError && error.status === 404))
    );
}

export async function loadRecap(
    { queryClient, apiClient }: LoaderContext,
    username: string,
) {
    await Promise.all([
        ensureOr404(() =>
            queryClient.fetchQuery(recapOptions(username, apiClient)),
        ),
        queryClient.prefetchQuery(
            userProfileOptions({ path: { username }, client: apiClient }),
        ),
    ]);
}
