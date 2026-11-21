import {
    type NotificationGroupResponse,
    type NotificationResponse,
    NotificationTypeEnum,
} from '@hikka/api';

import { getDeclensionWord, type WordForms } from './i18n/declension';
import { REPLY_FORMS, TIMES_FORMS } from './i18n/word-forms';
import type {
    GroupedNotifications,
    NotificationActor,
    NotificationItem,
} from './notifications';

/**
 * A server-side aggregate of similar notifications (same kind, same Kyiv day).
 * `items` holds the newest members only (up to 50); the counters cover the whole group.
 */
export type NotificationGroup<T extends NotificationItem = NotificationItem> = {
    reference: string;
    type: NotificationTypeEnum;
    created: number;
    count: number;
    unseen: number;
    actors: number;
    targets: number;
    items: T[];
};

export const convertNotificationGroup = <T extends NotificationItem>(
    response: NotificationGroupResponse,
    convert: (notification: NotificationResponse) => T | null,
): NotificationGroup<T> | null => {
    const items = response.notifications
        .map(convert)
        .filter((item): item is T => item !== null);
    if (items.length === 0) return null;

    return {
        reference: response.reference,
        type: response.notification_type,
        created: response.created,
        count: response.count,
        unseen: response.unseen,
        actors: response.actors,
        targets: response.targets,
        items,
    };
};

type GroupCopy = {
    subject: readonly [one: string, many: string];
    verb: readonly [one: string, many: string];
    object: {
        same: string;
        forms?: WordForms;
        prefix?: string;
        countBy?: 'target' | 'item';
    };
};

const USER_SUBJECT = ['Користувач', 'Користувачі'] as const;
const MODERATOR_SUBJECT = ['Модератор', 'Модератори'] as const;
const RATED_VERB = ['оцінив', 'оцінили'] as const;

const EDIT_OBJECT: GroupCopy['object'] = {
    same: 'Вашу правку',
    forms: ['Вашу правку', 'Ваші правки', 'Ваших правок'],
};

const COMMENT_OBJECT: GroupCopy['object'] = {
    same: 'Ваш коментар',
    forms: ['Ваш коментар', 'Ваші коментарі', 'Ваших коментарів'],
};

const LEFT_COMMENT_COPY: GroupCopy = {
    subject: USER_SUBJECT,
    verb: ['залишив', 'залишили'],
    object: {
        same: 'коментар',
        forms: ['коментар', 'коментарі', 'коментарів'],
        countBy: 'item',
    },
};

const GROUP_COPY: Partial<Record<NotificationTypeEnum, GroupCopy>> = {
    [NotificationTypeEnum.EDIT_ACCEPTED]: {
        subject: MODERATOR_SUBJECT,
        verb: ['прийняв', 'прийняли'],
        object: EDIT_OBJECT,
    },
    [NotificationTypeEnum.EDIT_DENIED]: {
        subject: MODERATOR_SUBJECT,
        verb: ['відхилив', 'відхилили'],
        object: EDIT_OBJECT,
    },
    [NotificationTypeEnum.EDIT_UPDATED]: {
        subject: MODERATOR_SUBJECT,
        verb: ['оновив', 'оновили'],
        object: EDIT_OBJECT,
    },
    // Counted per reply: the payload names the thread root, not the comment replied to.
    [NotificationTypeEnum.COMMENT_REPLY]: {
        subject: USER_SUBJECT,
        verb: ['залишив', 'залишили'],
        object: { same: 'відповідь', forms: REPLY_FORMS, countBy: 'item' },
    },
    [NotificationTypeEnum.COMMENT_TAG]: {
        subject: USER_SUBJECT,
        verb: ['згадав', 'згадали'],
        object: {
            same: 'Вас у коментарі',
            forms: ['коментарі', 'коментарях', 'коментарях'],
            prefix: 'Вас у ',
        },
    },
    [NotificationTypeEnum.EDIT_COMMENT]: LEFT_COMMENT_COPY,
    [NotificationTypeEnum.COLLECTION_COMMENT]: LEFT_COMMENT_COPY,
    [NotificationTypeEnum.ARTICLE_COMMENT]: LEFT_COMMENT_COPY,
    [NotificationTypeEnum.COMMENT_VOTE]: {
        subject: USER_SUBJECT,
        verb: RATED_VERB,
        object: COMMENT_OBJECT,
    },
    [NotificationTypeEnum.ARTICLE_VOTE]: {
        subject: USER_SUBJECT,
        verb: RATED_VERB,
        object: {
            same: 'Вашу статтю',
            forms: ['Вашу статтю', 'Ваші статті', 'Ваших статей'],
        },
    },
    [NotificationTypeEnum.COLLECTION_VOTE]: {
        subject: USER_SUBJECT,
        verb: RATED_VERB,
        object: {
            same: 'Вашу колекцію',
            forms: ['Вашу колекцію', 'Ваші колекції', 'Ваших колекцій'],
        },
    },
    [NotificationTypeEnum.FOLLOW]: {
        subject: USER_SUBJECT,
        verb: ['підписався', 'підписалися'],
        object: { same: 'на Ваш профіль' },
    },
};

// `total` is the server's distinct actor count, which can exceed the names in the returned items.
const formatActors = (usernames: string[], total: number): string => {
    const [first, second] = usernames.map((u) => `**${u}**`);
    if (total === 1) return first;
    if (!second) return `${first} та ще ${total - 1}`;
    if (total === 2) return `${first} і ${second}`;
    return `${first}, ${second} та ще ${total - 2}`;
};

/** Distinct actors of a group, newest first. */
export const getNotificationGroupActors = (
    items: NotificationItem[],
): NotificationActor[] => {
    const actors = new Map<string, NotificationActor>();
    for (const { actor } of items) {
        if (actor?.username && !actors.has(actor.username))
            actors.set(actor.username, actor);
    }
    return [...actors.values()];
};

/** A one-line Ukrainian summary of a group, e.g. "Користувачі **a** і **b** оцінили Вашу колекцію". */
export const getNotificationGroupDescription = ({
    type,
    count,
    actors,
    targets,
    items,
}: NotificationGroup): string => {
    const [latest] = items;

    // Members are per anime; a status-only update carries no episode.
    if (type === NotificationTypeEnum.SCHEDULE_ANIME) {
        const episodes = [
            ...new Set(
                items.flatMap((i) =>
                    i.episode === undefined ? [] : [i.episode],
                ),
            ),
        ].sort((a, b) => a - b);
        if (episodes.length === 0) return latest.description;
        if (episodes.length === 1)
            return `Вийшов **${episodes[0]}** епізод аніме`;
        const first = episodes[0];
        const last = episodes[episodes.length - 1];
        const list =
            last - first + 1 === episodes.length
                ? `**${first}–${last}**`
                : episodes.map((e) => `**${e}**`).join(', ');
        return `Вийшли епізоди ${list} аніме`;
    }

    if (type === NotificationTypeEnum.THIRDPARTY_LOGIN) {
        return `${latest.description} **${count}** ${getDeclensionWord(count, TIMES_FORMS)}`;
    }

    const copy = GROUP_COPY[type];
    if (!copy) return latest.description;

    const usernames = getNotificationGroupActors(items).map(
        (actor) => actor.username as string,
    );
    // Anonymous members (downvotes) are never named, so they do not make the subject plural.
    const actorCount =
        usernames.length === 0 ? 0 : Math.max(actors, usernames.length);
    const isMany = actorCount > 1;
    const subject =
        usernames.length === 0
            ? 'Хтось'
            : `${copy.subject[isMany ? 1 : 0]} ${formatActors(usernames, actorCount)}`;

    const { same, forms, prefix = '', countBy = 'target' } = copy.object;
    const objectCount = countBy === 'item' ? count : targets;
    const object =
        !forms || (objectCount <= 1 && countBy === 'target')
            ? same
            : `${prefix}**${objectCount}** ${getDeclensionWord(objectCount, forms)}`;

    return `${subject} ${copy.verb[isMany ? 1 : 0]} ${object}`;
};

// Must match the backend's grouping day, so a group lands in the section of its own day.
// Older tz databases (Android before tzdata 2022b) only know the legacy `Europe/Kiev`,
// and Hermes throws on unknown zones, so build lazily and fall back.
let groupDayFormat: Intl.DateTimeFormat | undefined;

const getGroupDayFormat = (): Intl.DateTimeFormat => {
    if (groupDayFormat) return groupDayFormat;
    const format = (timeZone: string) =>
        new Intl.DateTimeFormat('en-US', {
            timeZone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        });
    try {
        groupDayFormat = format('Europe/Kyiv');
    } catch {
        groupDayFormat = format('Europe/Kiev');
    }
    return groupDayFormat;
};

// ISO date (YYYY-MM-DD) of `ms` in Kyiv, shifted by `offsetDays`.
const groupDay = (ms: number, offsetDays = 0): string => {
    const parts = Object.fromEntries(
        getGroupDayFormat()
            .formatToParts(ms)
            .map((p) => [p.type, p.value]),
    );
    return new Date(
        Date.UTC(+parts.year, +parts.month - 1, +parts.day + offsetDays),
    )
        .toISOString()
        .slice(0, 10);
};

/** Splits groups into sections by the Kyiv day in their reference (`type:subkey:YYYY-MM-DD`). */
export const groupNotificationGroupsByDay = <T extends NotificationItem>(
    groups: NotificationGroup<T>[],
    now = Date.now(),
): GroupedNotifications<NotificationGroup<T>> => {
    const today = groupDay(now);
    const yesterday = groupDay(now, -1);
    const result: GroupedNotifications<NotificationGroup<T>> = {
        today: [],
        yesterday: [],
        earlier: [],
    };

    for (const group of groups) {
        const day = group.reference.slice(group.reference.lastIndexOf(':') + 1);
        if (day === today) result.today.push(group);
        else if (day === yesterday) result.yesterday.push(group);
        else result.earlier.push(group);
    }

    return result;
};
