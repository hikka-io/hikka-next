import { describe, expect, it } from 'vitest';

import {
    ContentTypeEnum,
    type HistoryResponse,
    HistoryTypeEnum,
    type UserResponseWithRead,
    type UserResponseWithWatch,
} from '@hikka/api';

import {
    extractFollowingStatusDates,
    followingSummary,
    resolveFollowingStatusDate,
    sortFollowings,
} from './following';

const USER = {
    reference: 'u1',
    updated: null,
    created: 0,
    description: null,
    username: 'someone',
    links: [],
    cover: null,
    active: false,
    avatar: '',
    role: 'user',
};

const ENTRY = {
    reference: 'e1',
    note: null,
    updated: 1000,
    created: 500,
    start_date: null as number | null,
    end_date: null as number | null,
};

const watcher = (
    status: string,
    episodes: number,
    score = 0,
    overrides: Partial<typeof ENTRY> = {},
    userOverrides: Partial<typeof USER> = {},
) =>
    ({
        ...USER,
        ...userOverrides,
        watch: [
            {
                ...ENTRY,
                ...overrides,
                status,
                episodes,
                score,
                rewatches: 0,
                duration: 0,
            },
        ],
    }) as UserResponseWithWatch;

const reader = (
    status: string,
    chapters: number,
    score = 0,
    overrides: Partial<typeof ENTRY> = {},
    userOverrides: Partial<typeof USER> = {},
) =>
    ({
        ...USER,
        ...userOverrides,
        read: [
            {
                ...ENTRY,
                ...overrides,
                status,
                chapters,
                volumes: 0,
                rereads: 0,
                score,
            },
        ],
    }) as UserResponseWithRead;

const historyItem = (
    overrides: Partial<HistoryResponse> & {
        slug?: string;
        userRef?: string;
    },
): HistoryResponse =>
    ({
        reference: overrides.reference ?? 'h1',
        history_type: overrides.history_type ?? HistoryTypeEnum.WATCH,
        created: overrides.created ?? 2000,
        updated: overrides.updated ?? 2000,
        user: { ...USER, reference: overrides.userRef ?? 'u1' },
        content: overrides.slug
            ? ({ slug: overrides.slug, data_type: 'anime' } as never)
            : null,
        data: overrides.data ?? {},
    }) as HistoryResponse;

describe('resolveFollowingStatusDate', () => {
    it('prefers an explicit history timestamp when present', () => {
        expect(
            resolveFollowingStatusDate(
                {
                    status: 'watching',
                    created: 100,
                    updated: 500,
                    start_date: 200,
                    end_date: null,
                },
                350,
            ),
        ).toBe(350);
    });

    it('uses end_date for completed, start_date for watching/reading, created for planned, and updated otherwise', () => {
        expect(
            resolveFollowingStatusDate({
                status: 'completed',
                created: 100,
                updated: 500,
                start_date: 200,
                end_date: 400,
            }),
        ).toBe(400);

        expect(
            resolveFollowingStatusDate({
                status: 'completed',
                created: 100,
                updated: 500,
                start_date: 200,
                end_date: null,
            }),
        ).toBe(500);

        expect(
            resolveFollowingStatusDate({
                status: 'watching',
                created: 100,
                updated: 500,
                start_date: 250,
                end_date: null,
            }),
        ).toBe(250);

        expect(
            resolveFollowingStatusDate({
                status: 'reading',
                created: 100,
                updated: 500,
                start_date: null,
                end_date: null,
            }),
        ).toBe(500);

        expect(
            resolveFollowingStatusDate({
                status: 'planned',
                created: 100,
                updated: 500,
                start_date: null,
                end_date: null,
            }),
        ).toBe(100);

        expect(
            resolveFollowingStatusDate({
                status: 'on_hold',
                created: 100,
                updated: 500,
                start_date: 200,
                end_date: null,
            }),
        ).toBe(500);

        expect(
            resolveFollowingStatusDate({
                status: 'dropped',
                created: 100,
                updated: 500,
                start_date: 200,
                end_date: null,
            }),
        ).toBe(500);
    });
});

describe('extractFollowingStatusDates', () => {
    it('extracts the latest status change per user and status for the matching title', () => {
        const items = [
            // Episode-only update: must be ignored
            historyItem({
                slug: 'frieren',
                userRef: 'u1',
                updated: 4000,
                data: {
                    before: { status: 'watching', episodes: 3 },
                    after: { status: 'watching', episodes: 4 },
                },
            }),
            // Status changed to watching
            historyItem({
                slug: 'frieren',
                userRef: 'u1',
                updated: 3000,
                data: {
                    before: { status: 'planned' },
                    after: { status: 'watching' },
                },
            }),
            // Earlier watching event for same user: newer timestamp must win
            historyItem({
                slug: 'frieren',
                userRef: 'u1',
                updated: 1500,
                data: {
                    before: { status: null },
                    after: { status: 'watching' },
                    new_watch: true,
                },
            }),
            // Different slug: must be ignored
            historyItem({
                slug: 'other-anime',
                userRef: 'u2',
                updated: 5000,
                data: {
                    before: { status: 'watching' },
                    after: { status: 'completed' },
                },
            }),
            // Different content type: must be ignored for anime
            historyItem({
                slug: 'frieren',
                userRef: 'u2',
                history_type: HistoryTypeEnum.READ_MANGA,
                updated: 5000,
                data: {
                    before: { status: null },
                    after: { status: 'completed' },
                    new_read: true,
                },
            }),
        ];

        const dates = extractFollowingStatusDates(
            items,
            ContentTypeEnum.ANIME,
            'frieren',
        );

        expect(dates.get('u1:watching')).toBe(3000);
        expect(dates.has('u2:completed')).toBe(false);
    });
});

describe('followingSummary', () => {
    it('shows the status, episodes in progress, score, medium, statusKey and statusDate', () => {
        expect(
            followingSummary(watcher('watching', 5, 8, { start_date: 900 })),
        ).toEqual({
            medium: 'watch',
            statusKey: 'watching',
            status: 'Дивлюсь',
            progress: '5 еп.',
            score: 8,
            statusDate: 900,
        });
    });

    it('overrides statusDate from history statusDates when available', () => {
        const statusDates = new Map([['u1:watching', 2500]]);

        expect(
            followingSummary(
                watcher('watching', 5, 8, { start_date: 900 }),
                statusDates,
            )?.statusDate,
        ).toBe(2500);
    });

    it('shows chapters for readers', () => {
        expect(followingSummary(reader('reading', 40))).toMatchObject({
            medium: 'read',
            statusKey: 'reading',
            status: 'Читаю',
            progress: '40 розд.',
        });
    });

    it('hides the progress of completed, planned and empty entries', () => {
        expect(followingSummary(watcher('completed', 12))?.progress).toBe(null);
        expect(followingSummary(reader('planned', 3))?.progress).toBe(null);
        expect(followingSummary(watcher('dropped', 0))?.progress).toBe(null);
    });

    it('is null without an entry', () => {
        expect(
            followingSummary({ ...USER, watch: [] } as UserResponseWithWatch),
        ).toBe(null);
    });
});

describe('sortFollowings', () => {
    const uCompleted = watcher(
        'completed',
        12,
        10,
        { end_date: 2000 },
        { reference: 'u1', username: 'alice' },
    );
    const uWatching = watcher(
        'watching',
        6,
        0,
        { start_date: 4000 },
        { reference: 'u2', username: 'bob' },
    );
    const uPlanned = watcher(
        'planned',
        0,
        0,
        { created: 3000 },
        { reference: 'u3', username: 'carol' },
    );
    const uDropped = watcher(
        'dropped',
        2,
        5,
        { updated: 1000 },
        { reference: 'u4', username: 'dave' },
    );
    const all = [uPlanned, uDropped, uCompleted, uWatching];

    it('sorts by score descending, then date descending', () => {
        expect(sortFollowings(all, 'score').map((u) => u.username)).toEqual([
            'alice',
            'dave',
            'bob',
            'carol',
        ]);
    });

    it('sorts by statusDate descending', () => {
        expect(sortFollowings(all, 'date').map((u) => u.username)).toEqual([
            'bob',
            'carol',
            'alice',
            'dave',
        ]);
    });

    it('sorts by status priority (watching/reading -> completed -> on_hold -> planned -> dropped)', () => {
        expect(sortFollowings(all, 'status').map((u) => u.username)).toEqual([
            'bob',
            'alice',
            'carol',
            'dave',
        ]);
    });

    it('respects enriched statusDates when sorting by date', () => {
        const statusDates = new Map([['u4:dropped', 9000]]);
        expect(
            sortFollowings(all, 'date', statusDates).map((u) => u.username),
        ).toEqual(['dave', 'bob', 'carol', 'alice']);
    });
});
