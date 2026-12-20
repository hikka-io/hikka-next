import {
    type Client,
    getDigestOptions,
    getUserDigestPrivacyOptions,
    userProfileOptions,
} from '@hikka/api';

import { ensureOr404 } from '@/utils/api/ensure-or-404';
import type { LoaderContext } from '@/utils/api/loader-prefetch';

export const RECAP_NAME = 'year-summary-2026';

export function recapOptions(username: string, client?: Client) {
    return getDigestOptions({ path: { username, name: RECAP_NAME }, client });
}

export function recapPrivacyOptions(username: string, client?: Client) {
    return getUserDigestPrivacyOptions({
        path: { username, name: RECAP_NAME },
        client,
    });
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
