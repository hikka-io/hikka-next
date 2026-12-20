import {
    ContentTypeEnum,
    type HistoryResponse,
    HistoryTypeEnum,
    type MainContentTypeEnum,
    type PaginationResponse,
    type ReadResponseBase,
    ReadStatusEnum,
    type WatchResponseBase,
    WatchStatusEnum,
} from '@hikka/api';

import { resolveFollowingStatusDate } from '../following';
import type { ListEntryData } from './convert-list-entry';
import type { HistoryMedium } from './types';

export type TitleStatusEventKind = 'status' | 'delete' | 'created';

export type TitleStatusEvent = {
    id: string;
    medium: HistoryMedium;
    kind: TitleStatusEventKind;
    status?: WatchStatusEnum | ReadStatusEnum;
    label: string;
    /** Unix timestamp in seconds. */
    timestamp: number;
    source: 'history' | 'entry';
};

type ContentHistoryConfig = {
    entryType: HistoryTypeEnum;
    deleteType: HistoryTypeEnum;
    medium: HistoryMedium;
    activeStatus: WatchStatusEnum | ReadStatusEnum;
};

const CONTENT_HISTORY_CONFIG: Record<
    MainContentTypeEnum,
    ContentHistoryConfig
> = {
    [ContentTypeEnum.ANIME]: {
        entryType: HistoryTypeEnum.WATCH,
        deleteType: HistoryTypeEnum.WATCH_DELETE,
        medium: 'watch',
        activeStatus: WatchStatusEnum.WATCHING,
    },
    [ContentTypeEnum.MANGA]: {
        entryType: HistoryTypeEnum.READ_MANGA,
        deleteType: HistoryTypeEnum.READ_MANGA_DELETE,
        medium: 'read',
        activeStatus: ReadStatusEnum.READING,
    },
    [ContentTypeEnum.NOVEL]: {
        entryType: HistoryTypeEnum.READ_NOVEL,
        deleteType: HistoryTypeEnum.READ_NOVEL_DELETE,
        medium: 'read',
        activeStatus: ReadStatusEnum.READING,
    },
};

function labelForStatus(
    medium: HistoryMedium,
    status: WatchStatusEnum | ReadStatusEnum,
    seenStatuses: Set<string>,
): string {
    switch (status) {
        case 'planned':
            return seenStatuses.has('planned')
                ? 'Повернуто у заплановане'
                : 'Додано у заплановане';
        case 'watching':
            return seenStatuses.has('watching')
                ? 'Повернуто до перегляду'
                : 'Початок перегляду';
        case 'reading':
            return seenStatuses.has('reading')
                ? 'Повернуто до читання'
                : 'Початок читання';
        case 'on_hold':
            return 'Відкладено';
        case 'completed':
            return 'Завершено';
        case 'dropped':
            return 'Закинуто';
        default:
            return medium === 'watch'
                ? 'Оновлено перегляд'
                : 'Оновлено читання';
    }
}

const CREATED_FALLBACK_GAP_SECONDS = 60;

/**
 * Extracts chronological status-change milestones for a single title from the
 * viewer's history feed, falling back to the current list entry's timestamps
 * (`created`, `start_date`, `end_date`, `updated`) when history is incomplete
 * or predates the scanned window (e.g. imported lists or older entries).
 */
export function extractTitleStatusHistory(
    history: readonly HistoryResponse[] | undefined,
    contentType: MainContentTypeEnum,
    slug: string,
    entry?: Pick<
        WatchResponseBase | ReadResponseBase,
        'status' | 'created' | 'updated' | 'start_date' | 'end_date'
    > | null,
): TitleStatusEvent[] {
    const config = CONTENT_HISTORY_CONFIG[contentType];
    const matching = (history ?? [])
        .filter(
            (item) =>
                item.content?.slug === slug &&
                (item.history_type === config.entryType ||
                    item.history_type === config.deleteType),
        )
        .sort(
            (a, b) =>
                (a.updated || a.created) - (b.updated || b.created) ||
                a.created - b.created,
        );

    const seenStatuses = new Set<string>();
    const events: TitleStatusEvent[] = [];

    for (const item of matching) {
        const timestamp = item.updated || item.created;
        if (timestamp <= 0) continue;

        if (item.history_type === config.deleteType) {
            events.push({
                id: item.reference,
                medium: config.medium,
                kind: 'delete',
                label: 'Видалено зі списку',
                timestamp,
                source: 'history',
            });
            continue;
        }

        const data = item.data as ListEntryData | null | undefined;
        const beforeStatus = data?.before?.status;
        const afterStatus = data?.after?.status;

        if (beforeStatus && !afterStatus) {
            events.push({
                id: item.reference,
                medium: config.medium,
                kind: 'delete',
                label: 'Видалено зі списку',
                timestamp,
                source: 'history',
            });
            continue;
        }

        if (!afterStatus) continue;

        const changed =
            afterStatus !== beforeStatus ||
            Boolean(data?.new_watch || data?.new_read);

        if (!changed) continue;

        events.push({
            id: item.reference,
            medium: config.medium,
            kind: 'status',
            status: afterStatus,
            label: labelForStatus(config.medium, afterStatus, seenStatuses),
            timestamp,
            source: 'history',
        });
        seenStatuses.add(afterStatus);
    }

    if (!entry) return events;

    const synthesized: TitleStatusEvent[] = [];
    const hasStatus = (status: string) =>
        events.some((e) => e.kind === 'status' && e.status === status) ||
        synthesized.some((e) => e.kind === 'status' && e.status === status);

    if (
        entry.start_date &&
        entry.start_date > 0 &&
        !hasStatus(config.activeStatus)
    ) {
        synthesized.push({
            id: `entry:start:${entry.start_date}`,
            medium: config.medium,
            kind: 'status',
            status: config.activeStatus,
            label: labelForStatus(
                config.medium,
                config.activeStatus,
                seenStatuses,
            ),
            timestamp: entry.start_date,
            source: 'entry',
        });
        seenStatuses.add(config.activeStatus);
    }

    if (entry.end_date && entry.end_date > 0 && !hasStatus('completed')) {
        synthesized.push({
            id: `entry:end:${entry.end_date}`,
            medium: config.medium,
            kind: 'status',
            status: 'completed',
            label: labelForStatus(config.medium, 'completed', seenStatuses),
            timestamp: entry.end_date,
            source: 'entry',
        });
        seenStatuses.add('completed');
    }

    const currentStatus = entry.status as WatchStatusEnum | ReadStatusEnum;
    const lastEvent = events.at(-1);
    const missingCurrent =
        !hasStatus(currentStatus) ||
        (events.length > 0 &&
            (lastEvent?.kind !== 'status' ||
                lastEvent.status !== currentStatus));

    if (
        missingCurrent &&
        !synthesized.some((e) => e.status === currentStatus)
    ) {
        const timestamp = resolveFollowingStatusDate(entry);
        if (timestamp > 0) {
            synthesized.push({
                id: `entry:current:${currentStatus}:${timestamp}`,
                medium: config.medium,
                kind: 'status',
                status: currentStatus,
                label: labelForStatus(
                    config.medium,
                    currentStatus,
                    seenStatuses,
                ),
                timestamp,
                source: 'entry',
            });
            seenStatuses.add(currentStatus);
        }
    }

    const combined = [...events, ...synthesized].sort(
        (a, b) => a.timestamp - b.timestamp,
    );

    // For older or imported entries with no history records at all, include when
    // the title was first added if it clearly predates the earliest milestone.
    if (events.length === 0 && entry.created > 0) {
        const earliest = combined[0]?.timestamp ?? Infinity;
        if (entry.created < earliest - CREATED_FALLBACK_GAP_SECONDS) {
            combined.unshift({
                id: `entry:created:${entry.created}`,
                medium: config.medium,
                kind: 'created',
                label: 'Додано до списку',
                timestamp: entry.created,
                source: 'entry',
            });
        }
    }

    return combined;
}

type HistoryPageLike = {
    list: readonly Pick<HistoryResponse, 'created' | 'updated'>[];
    pagination: Pick<PaginationResponse, 'page' | 'pages'>;
};

/**
 * Decides whether another `/history/user/{username}` page should be fetched to
 * find status transitions for a list entry. Stops once `maxPages` are loaded,
 * there are no more pages, or the oldest loaded item is already older than the
 * entry's creation timestamp.
 */
export function shouldScanMoreUserHistory(
    pages: readonly HistoryPageLike[] | undefined,
    entryCreated: number,
    maxPages: number,
): boolean {
    if (!pages?.length || pages.length >= maxPages) return false;

    const lastPage = pages.at(-1);
    if (!lastPage || lastPage.pagination.page >= lastPage.pagination.pages) {
        return false;
    }

    const oldest = lastPage.list.at(-1);
    if (!oldest) return false;

    const oldestTimestamp = oldest.created || oldest.updated;
    return oldestTimestamp >= entryCreated;
}
