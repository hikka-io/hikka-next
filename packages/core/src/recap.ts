import type { UserResponse } from '@hikka/api';

// The digest name doubles as the user flag the backend sets while the recap is public.
export const RECAP_NAME = 'year-summary-2026';

export function recapPath(username: string): string {
    return `/recap/2026/${username}`;
}

export function hasPublicRecap(
    user: Partial<Pick<UserResponse, 'flags'>> | null | undefined,
): boolean {
    return user?.flags?.includes(RECAP_NAME) ?? false;
}
