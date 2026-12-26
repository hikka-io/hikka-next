import type { UserResponse } from '@hikka/api';

import { CONTENT_TYPES } from './labels/content-types';

// The digest name doubles as the user flag the backend sets while the recap is public.
export const RECAP_NAME = 'year-summary-2026';

const RECAP_YEAR = 2026;

export function recapPath(username: string): string {
    return `/recap/${RECAP_YEAR}/${username}`;
}

export function hasPublicRecap(
    user: Partial<Pick<UserResponse, 'flags'>> | null | undefined,
): boolean {
    return user?.flags?.includes(RECAP_NAME) ?? false;
}

type ContainerPreview = {
    container_type?: string;
    container_data?: { username?: string; year?: number };
};

/** How to name and open the recap a comment was written under, from the comment's `preview`. */
export function recapReference(preview: object | null | undefined) {
    const { container_type, container_data } = (preview ??
        {}) as ContainerPreview;
    if (
        container_type !== 'year_summary' ||
        container_data?.year !== RECAP_YEAR ||
        !container_data.username
    )
        return undefined;

    return {
        title: `@${container_data.username}`,
        typeLabel: `${CONTENT_TYPES.container.title_ua} ${RECAP_YEAR}`,
        to: recapPath(container_data.username),
    };
}
