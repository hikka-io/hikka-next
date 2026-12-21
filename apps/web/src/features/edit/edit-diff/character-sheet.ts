import type { CharacterInfoResponse } from '@hikka/api';

import type {
    CharacterDetailArgs,
    CharacterDetailValueArgs,
    CharacterMediaArgs,
    CharacterRelationArgs,
} from '../types';
import type { CharacterItems, CharacterSheet, ItemField } from './types';

// Optional values may be empty or missing, it has to be the same thing

const getValue = ({ value, content, url }: CharacterDetailValueArgs) => ({
    value,
    ...(content && {
        content: { content_type: content.content_type, slug: content.slug },
    }),
    ...(url && { url }),
});

/** Extra values may be hidden one by one, a missing spoiler means none. */
const getExtraValue = (entry: CharacterDetailValueArgs) => {
    const value = getValue(entry);

    if (entry.spoiler) {
        return { ...value, spoiler: true };
    }

    return value;
};

const getDetail = (detail: CharacterDetailArgs): CharacterDetailArgs => {
    const extraValues = (detail.extra_values ?? []).map(getExtraValue);

    return {
        ...getValue(detail),
        key: detail.key,
        spoiler: Boolean(detail.spoiler),
        ...(detail.icon && { icon: detail.icon }),
        ...(extraValues.length > 0 && { extra_values: extraValues }),
    };
};

const getRelation = (relation: CharacterRelationArgs) => ({
    slug: relation.slug,
    related_role: relation.related_role,
    character_role: relation.character_role,
    spoiler: Boolean(relation.spoiler),
});

const getMedia = ({ url, title, spoiler }: CharacterMediaArgs) => ({
    url,
    title,
    spoiler: Boolean(spoiler),
});

/** Items of the edit in the shape they can be compared in. */
export const getItems = <Field extends ItemField>(
    sheet: CharacterSheet,
    field: Field,
): CharacterItems[Field] => {
    const items = (sheet[field] ?? []) as CharacterItems[Field];

    const getters: { [Key in ItemField]: () => CharacterItems[Key] } = {
        details: () => (items as CharacterItems['details']).map(getDetail),
        relations: () =>
            (items as CharacterItems['relations']).map(getRelation),
        media: () => (items as CharacterItems['media']).map(getMedia),
        external: () => items as CharacterItems['external'],
    };

    return getters[field]() as CharacterItems[Field];
};

const getFirstTitle = (
    title: CharacterInfoResponse['first_anime_appearance'],
) => {
    if (!title) return null;

    return { slug: title.slug, appearance_note: title.appearance_note };
};

/** Character in the shape its edits have. */
export const getCharacterSheet = (
    character: CharacterInfoResponse,
): CharacterSheet => ({
    ...character,
    // Only an uploaded image is edited, the original one is a fallback
    image: character.custom_image ?? null,
    first_anime_appearance: getFirstTitle(character.first_anime_appearance),
    first_manga_appearance: getFirstTitle(character.first_manga_appearance),
    first_novel_appearance: getFirstTitle(character.first_novel_appearance),
    // Derived relations belong to the other character
    relations: character.relations
        .filter(({ derived }) => !derived)
        .map(({ character: related, ...relation }) => ({
            ...relation,
            slug: related.slug,
        })),
});
