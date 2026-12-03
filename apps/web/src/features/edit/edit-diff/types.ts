import type { TElement } from 'platejs';

import type {
    CharacterDetailArgs,
    CharacterExternalArgs,
    CharacterMediaArgs,
    CharacterRelationArgs,
} from '../types';

export const DiffStatus = {
    UNCHANGED: 'unchanged',
    CHANGED: 'changed',
    REMOVED: 'removed',
    ADDED: 'added',
} as const;

export type DiffStatus = (typeof DiffStatus)[keyof typeof DiffStatus];

/** Added rows have no current value, removed ones have no proposed value. */
export type DiffItem<T> = {
    status: DiffStatus;
    current: T | null;
    proposed: T | null;
};

export type FieldDiff = DiffItem<unknown> & { field: string };

/** Part of the document: paragraph, list, table, image group, etc. */
export type BlockDiff = DiffItem<TElement>;

/** Fields which consist of items, each item has its own key. */
export type CharacterItems = {
    details: CharacterDetailArgs[];
    relations: CharacterRelationArgs[];
    media: CharacterMediaArgs[];
    external: CharacterExternalArgs[];
};

export type ItemField = keyof CharacterItems;

/** Values of the character in the same shape edits have. */
export type CharacterSheet = Record<string, unknown>;

export type CharacterDiff = {
    fields: FieldDiff[];
    blocks: BlockDiff[];
} & {
    [Field in ItemField]: DiffItem<CharacterItems[Field][number]>[];
};
