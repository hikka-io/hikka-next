import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    type NotificationGroupResponse,
    type NotificationResponse,
    NotificationTypeEnum,
} from '@hikka/api';

import {
    convertNotificationGroup,
    getNotificationGroupDescription,
    groupNotificationGroupsByDay,
    type NotificationGroup,
} from './notification-groups';
import type { NotificationItem } from './notifications';

let seq = 0;
const item = (
    type: NotificationTypeEnum,
    overrides: Partial<NotificationItem> = {},
): NotificationItem => ({
    reference: `ref-${++seq}`,
    type,
    created: 1_700_000_000,
    seen: true,
    title: 'title',
    description: 'description',
    href: '/x',
    accent: 'neutral',
    ...overrides,
});

const actor = (username: string) => ({ username, href: `/u/${username}` });

const group = (
    items: NotificationItem[],
    overrides: Partial<NotificationGroup> = {},
): NotificationGroup => ({
    reference: 'ref',
    type: items[0].type,
    created: items[0].created,
    count: items.length,
    unseen: 0,
    actors: new Set(items.map((i) => i.actor?.username).filter(Boolean)).size,
    targets: new Set(items.map((i) => i.href)).size,
    items,
    ...overrides,
});

describe('convertNotificationGroup', () => {
    const response = (
        notifications: Partial<NotificationResponse>[],
    ): NotificationGroupResponse => ({
        reference: 'follow::2026-11-07',
        notification_type: NotificationTypeEnum.FOLLOW,
        created: 1_700_000_000,
        count: 7,
        unseen: 2,
        actors: 7,
        targets: 0,
        notifications: notifications as NotificationResponse[],
    });

    it('keeps server counters and converts members', () => {
        const converted = convertNotificationGroup(
            response([{ reference: 'a' }, { reference: 'b' }]),
            (n) =>
                item(NotificationTypeEnum.FOLLOW, { reference: n.reference }),
        );

        expect(converted).toMatchObject({
            reference: 'follow::2026-11-07',
            type: NotificationTypeEnum.FOLLOW,
            count: 7,
            unseen: 2,
            actors: 7,
        });
        expect(converted?.items.map((i) => i.reference)).toStrictEqual([
            'a',
            'b',
        ]);
    });

    it('drops a group whose members all fail to convert', () => {
        expect(
            convertNotificationGroup(
                response([{ reference: 'a' }]),
                () => null,
            ),
        ).toBeNull();
    });
});

describe('getNotificationGroupDescription', () => {
    it('counts distinct edits accepted by one moderator', () => {
        const items = [1, 2, 3, 4, 5, 6].map((id) =>
            item(NotificationTypeEnum.EDIT_ACCEPTED, {
                actor: actor('Anifloppa'),
                href: `/edit/${id}`,
            }),
        );

        expect(getNotificationGroupDescription(group(items))).toBe(
            'Модератор **Anifloppa** прийняв **6** Ваших правок',
        );
    });

    it('lists voters on the same collection', () => {
        const items = ['Lorg0n', 'Nagicchi', 'copok', 'baaka', 'baaka'].map(
            (u) =>
                item(NotificationTypeEnum.COLLECTION_VOTE, {
                    actor: actor(u),
                    href: '/collections/c',
                    scoreSign: 1,
                }),
        );

        expect(getNotificationGroupDescription(group(items))).toBe(
            'Користувачі **Lorg0n**, **Nagicchi** та ще 2 оцінили Вашу колекцію',
        );
    });

    it('trusts server counters over the truncated member list', () => {
        const items = ['a', 'b'].map((u) =>
            item(NotificationTypeEnum.COMMENT_VOTE, { actor: actor(u) }),
        );

        expect(
            getNotificationGroupDescription(
                group(items, { count: 80, actors: 40, targets: 3 }),
            ),
        ).toBe(
            'Користувачі **a**, **b** та ще 38 оцінили **3** Ваші коментарі',
        );
    });

    it('names one actor and counts the rest', () => {
        const items = [
            item(NotificationTypeEnum.FOLLOW, { actor: actor('a') }),
        ];

        expect(
            getNotificationGroupDescription(group(items, { actors: 4 })),
        ).toBe('Користувачі **a** та ще 3 підписалися на Ваш профіль');
    });

    it('summarises new episodes as a range', () => {
        const items = [7, 6, 5].map((episode) =>
            item(NotificationTypeEnum.SCHEDULE_ANIME, { episode }),
        );

        expect(getNotificationGroupDescription(group(items))).toBe(
            'Вийшли епізоди **5–7** аніме',
        );
    });

    it('lists non-consecutive episodes', () => {
        const items = [7, 5].map((episode) =>
            item(NotificationTypeEnum.SCHEDULE_ANIME, { episode }),
        );

        expect(getNotificationGroupDescription(group(items))).toBe(
            'Вийшли епізоди **5**, **7** аніме',
        );
    });

    it('ignores status-only schedule updates', () => {
        const items = [
            item(NotificationTypeEnum.SCHEDULE_ANIME),
            item(NotificationTypeEnum.SCHEDULE_ANIME, { episode: 12 }),
        ];

        expect(getNotificationGroupDescription(group(items))).toBe(
            'Вийшов **12** епізод аніме',
        );
    });

    it('counts replies rather than replied-to comments', () => {
        const items = ['a', 'b', 'a'].map((u) =>
            item(NotificationTypeEnum.COMMENT_REPLY, { actor: actor(u) }),
        );

        expect(getNotificationGroupDescription(group(items))).toBe(
            'Користувачі **a** і **b** залишили **3** відповіді',
        );
    });

    it('counts repeated third-party logins', () => {
        const items = [
            item(NotificationTypeEnum.THIRDPARTY_LOGIN, {
                description:
                    'Ви авторизувались через сторонній застосунок **ukrsubs**',
            }),
        ];

        expect(
            getNotificationGroupDescription(group(items, { count: 5 })),
        ).toBe(
            'Ви авторизувались через сторонній застосунок **ukrsubs** **5** разів',
        );
    });

    it('falls back to an anonymous subject for downvotes', () => {
        const items = [1, 2].map(() =>
            item(NotificationTypeEnum.COMMENT_VOTE, { scoreSign: -1 }),
        );

        expect(getNotificationGroupDescription(group(items))).toBe(
            'Хтось оцінив Ваш коментар',
        );
        // Legacy rows can still make the server count downvoters
        expect(
            getNotificationGroupDescription(group(items, { actors: 2 })),
        ).toBe('Хтось оцінив Ваш коментар');
    });
});

describe('groupNotificationGroupsByDay', () => {
    const at = (day: string) =>
        group([item(NotificationTypeEnum.FOLLOW)], {
            reference: `follow::${day}`,
        });

    it('sections by the Kyiv day of the reference', () => {
        // 23:30 UTC on Nov 7 is already Nov 8 in Kyiv
        const now = Date.UTC(2026, 10, 7, 23, 30);
        const today = at('2026-11-08');
        const yesterday = at('2026-11-07');
        const earlier = at('2026-11-06');

        expect(
            groupNotificationGroupsByDay([today, yesterday, earlier], now),
        ).toStrictEqual({
            today: [today],
            yesterday: [yesterday],
            earlier: [earlier],
        });
    });

    it('crosses month boundaries', () => {
        const now = Date.UTC(2026, 11, 1, 12);
        const yesterday = at('2026-11-30');

        expect(
            groupNotificationGroupsByDay([yesterday], now).yesterday,
        ).toStrictEqual([yesterday]);
    });
});

describe('Kyiv day formatter', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.resetModules();
    });

    it('falls back to the legacy zone id on older tz databases', async () => {
        const RealFormat = Intl.DateTimeFormat;
        const spy = vi
            .spyOn(Intl, 'DateTimeFormat')
            // A `function`, not an arrow: the code under test calls it with `new`.
            // biome-ignore lint/complexity/useArrowFunction: must be constructible
            .mockImplementation(function (locale, options) {
                if (options?.timeZone === 'Europe/Kyiv')
                    throw new RangeError('Invalid timeZone');
                return new RealFormat(locale, options);
            });
        vi.resetModules();
        const { groupNotificationGroupsByDay: byDay } = await import(
            './notification-groups'
        );
        const today = group([item(NotificationTypeEnum.FOLLOW)], {
            reference: 'follow::2026-11-08',
        });

        expect(
            byDay([today], Date.UTC(2026, 10, 7, 23, 30)).today,
        ).toStrictEqual([today]);
        expect(spy).toHaveBeenCalledWith(
            'en-US',
            expect.objectContaining({ timeZone: 'Europe/Kiev' }),
        );
    });
});
