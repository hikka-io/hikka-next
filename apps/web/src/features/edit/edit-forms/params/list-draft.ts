/**
 * A name typed in a list field is kept in the form next to the list. It is
 * sent with the edit even if the user never pressed Enter or "+".
 */
export type ListItem = { value: string };

export const getListDraftName = (slug: string) => `${slug}__draft`;

/** Items of the list with the draft added, unless it is empty or repeated. */
export const addListDraft = (items: ListItem[], draft: unknown) => {
    if (typeof draft !== 'string') {
        return items;
    }

    const value = draft.trim();

    if (!value) {
        return items;
    }

    const exists = items.some(
        (item) => item.value.toLowerCase() === value.toLowerCase(),
    );

    if (exists) {
        return items;
    }

    return [...items, { value }];
};
