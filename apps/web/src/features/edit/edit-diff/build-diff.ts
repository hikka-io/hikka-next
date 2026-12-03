import { isEqual } from 'lodash-es';
import type { TElement } from 'platejs';

import { type CharacterInfoResponse, EditStatusEnum } from '@hikka/api';

import { getCharacterSheet, getItems } from './character-sheet';
import { diffDocuments, hasChanges, mergeDocuments } from './merge-documents';
import { mergeItems, toMap } from './merge-items';
import {
    type CharacterDiff,
    type CharacterItems,
    type CharacterSheet,
    type DiffItem,
    DiffStatus,
    type ItemField,
} from './types';

type Edit = {
    status: string;
    before: CharacterSheet | null;
    after: CharacterSheet;
};

type ItemKeys = {
    [Field in ItemField]: (item: CharacterItems[Field][number]) => string;
};

/** Same keys as on the backend. */
const ITEM_KEYS: ItemKeys = {
    details: ({ key }) => key.toLowerCase(),
    relations: ({ slug, related_role }) => JSON.stringify([slug, related_role]),
    media: ({ url }) => url,
    external: ({ url }) => url,
};

const ITEM_FIELDS = Object.keys(ITEM_KEYS);

const getStatus = (current: unknown, proposed: unknown): DiffStatus => {
    if (isEqual(current, proposed)) return DiffStatus.UNCHANGED;
    if (current === null) return DiffStatus.ADDED;
    if (proposed === null) return DiffStatus.REMOVED;

    return DiffStatus.CHANGED;
};

const getRow = <T>(current: T | null, proposed: T | null): DiffItem<T> => ({
    status: getStatus(current, proposed),
    current,
    proposed,
});

const diffItems = <T>(
    current: T[],
    proposed: T[],
    getKey: (item: T) => string,
): DiffItem<T>[] => {
    const currentItems = toMap(current, getKey);
    const proposedItems = toMap(proposed, getKey);
    const keys = new Set([...currentItems.keys(), ...proposedItems.keys()]);

    return [...keys].map((key) =>
        getRow(currentItems.get(key) ?? null, proposedItems.get(key) ?? null),
    );
};

/** Items are compared with the result of the merge, if there is a character. */
const buildItems = <Field extends ItemField>(
    field: Field,
    { before, after }: Edit,
    sheet: CharacterSheet | null,
): CharacterDiff[Field] => {
    type Item = CharacterItems[Field][number];

    if (!(field in after)) return [];

    const getKey = ITEM_KEYS[field] as (item: Item) => string;
    const base: Item[] = getItems(before ?? {}, field);
    const proposed: Item[] = getItems(after, field);

    if (!sheet) {
        return diffItems(base, proposed, getKey) as CharacterDiff[Field];
    }

    const current: Item[] = getItems(sheet, field);
    const result = mergeItems(base, proposed, current, getKey);

    // The current version may already have all the changes
    if (isEqual(current, result)) return [];

    return diffItems(current, result, getKey) as CharacterDiff[Field];
};

const buildBlocks = ({ before, after }: Edit, sheet: CharacterSheet | null) => {
    if (!('article' in after)) return [];

    const base = before?.article as TElement[] | null;
    const rows = diffDocuments(base, after.article as TElement[] | null);

    if (!sheet || !hasChanges(rows)) return rows;

    // Legacy description is converted by the author, it isn't added from scratch
    const current = (sheet.article as TElement[] | null) ?? base;
    const result = diffDocuments(current, mergeDocuments(rows, current));

    // The current version may already have all the changes
    return hasChanges(result) ? result : [];
};

const buildFields = ({ before, after }: Edit, sheet: CharacterSheet | null) => {
    const fields = Object.keys(after).filter(
        (field) => field !== 'article' && !ITEM_FIELDS.includes(field),
    );

    const rows = fields.map((field) => ({
        ...getRow((sheet ?? before)?.[field] ?? null, after[field] ?? null),
        field,
    }));

    if (!sheet) return rows;

    return rows.filter(({ status }) => status !== DiffStatus.UNCHANGED);
};

/**
 * Compares current version of the character with the proposed one. Changes of
 * the pending edit are merged into the current version in the same way as the
 * backend does it on accept. Finished edits keep both versions on their own.
 */
export const buildDiff = (
    edit: Edit,
    character?: CharacterInfoResponse,
): CharacterDiff => {
    const isPending = edit.status === EditStatusEnum.PENDING;
    const sheet = isPending && character ? getCharacterSheet(character) : null;

    return {
        fields: buildFields(edit, sheet),
        blocks: buildBlocks(edit, sheet),
        details: buildItems('details', edit, sheet),
        relations: buildItems('relations', edit, sheet),
        media: buildItems('media', edit, sheet),
        external: buildItems('external', edit, sheet),
    };
};
