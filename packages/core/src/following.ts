import {
    ContentTypeEnum,
    type HistoryResponse,
    HistoryTypeEnum,
    type MainContentTypeEnum,
    type ReadResponseBase,
    type ReadStatusEnum,
    type UserResponseWithRead,
    type UserResponseWithWatch,
    type WatchResponseBase,
    type WatchStatusEnum,
} from '@hikka/api';

import type { ListEntryData } from './history/convert-list-entry';
import type { HistoryMedium } from './history/types';
import { LIST_STATUS } from './labels';

export type FollowingUser = UserResponseWithWatch | UserResponseWithRead;

export type FollowingSort = 'score' | 'date' | 'status';

export type FollowingStatusKey = WatchStatusEnum | ReadStatusEnum;

export type FollowingSummary = {
    medium: HistoryMedium;
    statusKey: FollowingStatusKey;
    status: string;
    /** "12 еп." / "40 розд.", left out for completed and planned entries. */
    progress: string | null;
    score: number;
    /** Unix timestamp in seconds when the current status was set (best available). */
    statusDate: number;
};

export const FOLLOWING_STATUS_ORDER: Readonly<Record<string, number>> = {
    watching: 0,
    reading: 0,
    completed: 1,
    on_hold: 2,
    planned: 3,
    dropped: 4,
};

const HIDDEN_PROGRESS_STATUSES: readonly string[] = ['completed', 'planned'];

const CONTENT_HISTORY_TYPE: Record<MainContentTypeEnum, HistoryTypeEnum> = {
    [ContentTypeEnum.ANIME]: HistoryTypeEnum.WATCH,
    [ContentTypeEnum.MANGA]: HistoryTypeEnum.READ_MANGA,
    [ContentTypeEnum.NOVEL]: HistoryTypeEnum.READ_NOVEL,
};

const followingStatusDateKey = (userReference: string, status: string) =>
    `${userReference}:${status}`;

/**
 * Picks the best available timestamp (Unix seconds) for when a list entry entered
 * its current status, preferring an exact transition from `/history/following`
 * when available and falling back to the entry's own timestamps.
 */
export function resolveFollowingStatusDate(
    entry: Pick<
        WatchResponseBase | ReadResponseBase,
        'status' | 'created' | 'updated' | 'start_date' | 'end_date'
    >,
    historyTimestamp?: number,
): number {
    if (typeof historyTimestamp === 'number' && historyTimestamp > 0) {
        return historyTimestamp;
    }

    switch (entry.status) {
        case 'completed':
            return entry.end_date || entry.updated;
        case 'watching':
        case 'reading':
            return entry.start_date || entry.updated;
        case 'planned':
            return entry.created || entry.updated;
        default:
            return entry.updated;
    }
}

/**
 * Indexes the most recent status-change timestamp per `(user.reference, status)`
 * for a specific title from a `/history/following` page.
 */
export function extractFollowingStatusDates(
    history: readonly HistoryResponse[] | undefined,
    contentType: MainContentTypeEnum,
    slug: string,
): Map<string, number> {
    const dates = new Map<string, number>();

    if (!history?.length) return dates;

    const targetType = CONTENT_HISTORY_TYPE[contentType];

    for (const item of history) {
        if (item.history_type !== targetType || item.content?.slug !== slug) {
            continue;
        }

        const data = item.data as ListEntryData | null | undefined;
        const afterStatus = data?.after?.status;
        const beforeStatus = data?.before?.status;

        if (!afterStatus) continue;

        const changed =
            afterStatus !== beforeStatus ||
            Boolean(data?.new_watch || data?.new_read);

        if (!changed) continue;

        const timestamp = item.updated || item.created;
        if (timestamp <= 0) continue;

        const key = followingStatusDateKey(item.user.reference, afterStatus);
        const existing = dates.get(key) ?? 0;
        if (timestamp > existing) {
            dates.set(key, timestamp);
        }
    }

    return dates;
}

/** The list entry of a followed user who tracks the title, as the content page's "Відстежується" row shows it. */
export function followingSummary(
    user: FollowingUser,
    statusDates?: ReadonlyMap<string, number>,
): FollowingSummary | null {
    const watch = 'watch' in user;
    const entry: WatchResponseBase | ReadResponseBase | undefined = watch
        ? user.watch?.[0]
        : user.read?.[0];

    if (!entry) return null;

    const medium: HistoryMedium = watch ? 'watch' : 'read';
    const labels = LIST_STATUS[medium] as Record<
        string,
        { title_ua: string } | undefined
    >;
    const count = watch
        ? (entry as WatchResponseBase).episodes
        : (entry as ReadResponseBase).chapters;

    const historyTimestamp = statusDates?.get(
        followingStatusDateKey(user.reference, entry.status),
    );

    return {
        medium,
        statusKey: entry.status as FollowingStatusKey,
        status: labels[entry.status]?.title_ua ?? entry.status,
        progress:
            count > 0 && !HIDDEN_PROGRESS_STATUSES.includes(entry.status)
                ? `${count} ${watch ? 'еп.' : 'розд.'}`
                : null,
        score: entry.score,
        statusDate: resolveFollowingStatusDate(entry, historyTimestamp),
    };
}

const compareUsernames = (a: FollowingUser, b: FollowingUser) =>
    (a.username ?? '').localeCompare(b.username ?? '');

const statusRank = (status: string) => FOLLOWING_STATUS_ORDER[status] ?? 99;

/** Sorts followed users on a title page by score, status date, or list status without mutating the input array. */
export function sortFollowings<T extends FollowingUser>(
    users: readonly T[],
    sort: FollowingSort,
    statusDates?: ReadonlyMap<string, number>,
): T[] {
    return users
        .map((user) => ({
            user,
            summary: followingSummary(user, statusDates),
        }))
        .sort((a, b) => {
            if (!a.summary && !b.summary) {
                return compareUsernames(a.user, b.user);
            }
            if (!a.summary) return 1;
            if (!b.summary) return -1;

            switch (sort) {
                case 'date':
                    return (
                        b.summary.statusDate - a.summary.statusDate ||
                        b.summary.score - a.summary.score ||
                        compareUsernames(a.user, b.user)
                    );
                case 'status':
                    return (
                        statusRank(a.summary.statusKey) -
                            statusRank(b.summary.statusKey) ||
                        b.summary.statusDate - a.summary.statusDate ||
                        b.summary.score - a.summary.score ||
                        compareUsernames(a.user, b.user)
                    );
                default:
                    return (
                        b.summary.score - a.summary.score ||
                        b.summary.statusDate - a.summary.statusDate ||
                        compareUsernames(a.user, b.user)
                    );
            }
        })
        .map(({ user }) => user);
}
