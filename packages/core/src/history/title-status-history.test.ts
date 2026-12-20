import { describe, expect, it } from 'vitest';

import {
    ContentTypeEnum,
    type HistoryResponse,
    HistoryTypeEnum,
} from '@hikka/api';

import {
    extractTitleStatusHistory,
    shouldScanMoreUserHistory,
} from './title-status-history';

const makeHistory = (
    overrides: Partial<HistoryResponse> & { slug?: string },
): HistoryResponse =>
    ({
        reference: overrides.reference ?? 'h1',
        history_type: overrides.history_type ?? HistoryTypeEnum.WATCH,
        created: overrides.created ?? 1000,
        updated: overrides.updated ?? 1000,
        user: { reference: 'me', username: 'me' },
        content: overrides.slug ? ({ slug: overrides.slug } as never) : null,
        data: overrides.data ?? {},
    }) as HistoryResponse;

describe('extractTitleStatusHistory', () => {
    it('extracts chronological status transitions and skips progress/score-only edits', () => {
        const items = [
            makeHistory({
                reference: 'h5',
                updated: 5000,
                slug: 'frieren',
                data: {
                    before: { status: 'watching', episodes: 27 },
                    after: { status: 'completed', episodes: 28, score: 10 },
                },
            }),
            makeHistory({
                reference: 'h4',
                updated: 4000,
                slug: 'frieren',
                data: {
                    before: { status: 'on_hold' },
                    after: { status: 'watching' },
                },
            }),
            makeHistory({
                reference: 'h3',
                updated: 3000,
                slug: 'frieren',
                data: {
                    before: { status: 'watching' },
                    after: { status: 'on_hold' },
                },
            }),
            // Progress-only update: must be ignored
            makeHistory({
                reference: 'h2b',
                updated: 2500,
                slug: 'frieren',
                data: {
                    before: { status: 'watching', episodes: 1 },
                    after: { status: 'watching', episodes: 5 },
                },
            }),
            makeHistory({
                reference: 'h2',
                updated: 2000,
                slug: 'frieren',
                data: {
                    before: { status: 'planned' },
                    after: { status: 'watching' },
                },
            }),
            makeHistory({
                reference: 'h1',
                updated: 1000,
                slug: 'frieren',
                data: {
                    before: { status: null },
                    after: { status: 'planned' },
                    new_watch: true,
                },
            }),
            // Unrelated title
            makeHistory({
                reference: 'h-other',
                updated: 1500,
                slug: 'other-slug',
                data: {
                    before: { status: null },
                    after: { status: 'watching' },
                    new_watch: true,
                },
            }),
        ];

        const events = extractTitleStatusHistory(
            items,
            ContentTypeEnum.ANIME,
            'frieren',
            {
                status: 'completed',
                created: 1000,
                updated: 5000,
                start_date: 2000,
                end_date: 5000,
            },
        );

        expect(
            events.map(({ status, label, timestamp, source }) => ({
                status,
                label,
                timestamp,
                source,
            })),
        ).toEqual([
            {
                status: 'planned',
                label: 'Додано у заплановане',
                timestamp: 1000,
                source: 'history',
            },
            {
                status: 'watching',
                label: 'Початок перегляду',
                timestamp: 2000,
                source: 'history',
            },
            {
                status: 'on_hold',
                label: 'Відкладено',
                timestamp: 3000,
                source: 'history',
            },
            {
                status: 'watching',
                label: 'Повернуто до перегляду',
                timestamp: 4000,
                source: 'history',
            },
            {
                status: 'completed',
                label: 'Завершено',
                timestamp: 5000,
                source: 'history',
            },
        ]);
    });

    it('falls back to entry timestamps when history has no matching records', () => {
        const events = extractTitleStatusHistory(
            [],
            ContentTypeEnum.ANIME,
            'old-anime',
            {
                status: 'completed',
                created: 1000,
                updated: 4000,
                start_date: 2000,
                end_date: 3500,
            },
        );

        expect(
            events.map(({ kind, status, label, timestamp, source }) => ({
                kind,
                status,
                label,
                timestamp,
                source,
            })),
        ).toEqual([
            {
                kind: 'created',
                status: undefined,
                label: 'Додано до списку',
                timestamp: 1000,
                source: 'entry',
            },
            {
                kind: 'status',
                status: 'watching',
                label: 'Початок перегляду',
                timestamp: 2000,
                source: 'entry',
            },
            {
                kind: 'status',
                status: 'completed',
                label: 'Завершено',
                timestamp: 3500,
                source: 'entry',
            },
        ]);
    });

    it('uses reading labels for manga and novel entries', () => {
        const items = [
            makeHistory({
                reference: 'm1',
                history_type: HistoryTypeEnum.READ_MANGA,
                updated: 2000,
                slug: 'berserk',
                data: {
                    before: { status: null },
                    after: { status: 'reading' },
                    new_read: true,
                },
            }),
            makeHistory({
                reference: 'm2',
                history_type: HistoryTypeEnum.READ_MANGA,
                updated: 3000,
                slug: 'berserk',
                data: {
                    before: { status: 'reading' },
                    after: { status: 'dropped' },
                },
            }),
        ];

        const events = extractTitleStatusHistory(
            items,
            ContentTypeEnum.MANGA,
            'berserk',
        );

        expect(events.map((e) => [e.status, e.label])).toEqual([
            ['reading', 'Початок читання'],
            ['dropped', 'Закинуто'],
        ]);
    });

    it('handles delete events cleanly', () => {
        const items = [
            makeHistory({
                reference: 'd1',
                history_type: HistoryTypeEnum.WATCH_DELETE,
                updated: 3000,
                slug: 'frieren',
            }),
        ];

        const events = extractTitleStatusHistory(
            items,
            ContentTypeEnum.ANIME,
            'frieren',
        );

        expect(events).toEqual([
            {
                id: 'd1',
                medium: 'watch',
                kind: 'delete',
                label: 'Видалено зі списку',
                timestamp: 3000,
                source: 'history',
            },
        ]);
    });
});

describe('shouldScanMoreUserHistory', () => {
    it('stops early once the oldest loaded item predates entry.created', () => {
        const pages = [
            {
                list: [
                    { created: 5000, updated: 5000 },
                    { created: 1500, updated: 1500 },
                ],
                pagination: { page: 1, pages: 10 },
            },
        ];

        expect(shouldScanMoreUserHistory(pages, 2000, 5)).toBe(false);
        expect(shouldScanMoreUserHistory(pages, 1000, 5)).toBe(true);
    });

    it('stops at maxPages or on the last page', () => {
        const page = {
            list: [{ created: 5000, updated: 5000 }],
            pagination: { page: 1, pages: 10 },
        };

        expect(shouldScanMoreUserHistory([page, page], 1000, 2)).toBe(false);
        expect(
            shouldScanMoreUserHistory(
                [
                    {
                        list: [{ created: 5000, updated: 5000 }],
                        pagination: { page: 2, pages: 2 },
                    },
                ],
                1000,
                5,
            ),
        ).toBe(false);
    });
});
