import { isEqual } from 'lodash-es';

// Keep this file in sync with `app/edit/character/merge.py` of the backend

type GetKey<T> = (item: T) => string;

export const toMap = <T>(items: T[], getKey: GetKey<T>) =>
    new Map(items.map((item) => [getKey(item), item]));

/** Applies changes made between the base and the proposal to current items. */
export const mergeItems = <T>(
    base: T[],
    proposed: T[],
    current: T[],
    getKey: GetKey<T>,
): T[] => {
    const baseItems = toMap(base, getKey);
    const proposedItems = toMap(proposed, getKey);
    const result = toMap(current, getKey);

    for (const key of baseItems.keys()) {
        if (!proposedItems.has(key)) result.delete(key);
    }

    for (const [key, item] of proposedItems) {
        // It may be removed by someone else, the author didn't touch it
        if (baseItems.has(key) && isEqual(item, baseItems.get(key))) continue;

        result.set(key, item);
    }

    const baseOrder = [...baseItems.keys()].filter((key) =>
        proposedItems.has(key),
    );
    const proposedOrder = [...proposedItems.keys()].filter((key) =>
        baseItems.has(key),
    );

    if (isEqual(baseOrder, proposedOrder)) return [...result.values()];

    // The author has changed the order, so it has to be followed
    const ordered = [...proposedItems.keys()].filter((key) => result.has(key));
    const other = [...result.keys()].filter((key) => !proposedItems.has(key));

    return [...ordered, ...other].map((key) => result.get(key) as T);
};
