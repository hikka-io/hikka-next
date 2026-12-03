import type { ComponentType } from 'react';

import { isEqual, sortBy } from 'lodash-es';
import type { TElement, Value } from 'platejs';

import { ContentTypeEnum, type EditContentTypeEnum } from '@hikka/api';

import {
    markdownToDocument,
    normalizeDocument,
} from '@/components/plate/editor/document';
import {
    getCustomDetailIcon,
    getDetailEntries,
    isDetailSpoiler,
} from '@/utils/constants/character';
import { hasPendingUploads, trimEmptyBlocks } from '@/utils/plate';

import {
    ANIME_EDIT_GROUPS,
    ANIME_EDIT_PARAMS,
    CHARACTER_EDIT_GROUPS,
    CHARACTER_EDIT_PARAMS,
    MANGA_EDIT_GROUPS,
    MANGA_EDIT_PARAMS,
    NOVEL_EDIT_GROUPS,
    NOVEL_EDIT_PARAMS,
    PERSON_EDIT_GROUPS,
    PERSON_EDIT_PARAMS,
} from '../../../../utils/constants/edit';
import { addListDraft, getListDraftName, type ListItem } from './list-draft';
import type {
    CharacterDetailArgs,
    CharacterDetailContentArgs,
    CharacterMediaArgs,
    EditMainContent,
} from '../../types';
import InputParam from '../components/params/input-param';
import ListParam from '../components/params/list-param';
import MarkdownParam from '../components/params/markdown-param';

export const getEditParamComponent = (
    type: Hikka.EditParamType,
): ComponentType<any> => {
    switch (type) {
        case 'markdown':
            return MarkdownParam;
        case 'list':
            return ListParam;
        default:
            return InputParam;
    }
};

export const getEditParams = (
    content_type: EditContentTypeEnum,
    filter?: string[],
) => {
    let params: Record<string, Hikka.EditParam[]> = {};

    switch (content_type) {
        case ContentTypeEnum.ANIME:
            params = ANIME_EDIT_PARAMS;
            break;
        case ContentTypeEnum.MANGA:
            params = MANGA_EDIT_PARAMS;
            break;
        case ContentTypeEnum.NOVEL:
            params = NOVEL_EDIT_PARAMS;
            break;
        case ContentTypeEnum.CHARACTER:
            params = CHARACTER_EDIT_PARAMS;
            break;
        case ContentTypeEnum.PERSON:
            params = PERSON_EDIT_PARAMS;
            break;
    }

    if (!filter) {
        params = Object.fromEntries(
            Object.entries(params).map(([key, value]) => [
                key,
                value.filter((param) => !param.legacy),
            ]),
        );
    }

    if (filter) {
        params = Object.fromEntries(
            Object.keys(params)
                .map((key) => [
                    key,
                    params[key].filter((param) => filter.includes(param.slug)),
                ])
                .filter(([, value]) => value.length > 0),
        );
    }

    return params;
};

export const getEditGroups = (content_type: EditContentTypeEnum) => {
    switch (content_type) {
        case ContentTypeEnum.ANIME:
            return ANIME_EDIT_GROUPS;
        case ContentTypeEnum.MANGA:
            return MANGA_EDIT_GROUPS;
        case ContentTypeEnum.NOVEL:
            return NOVEL_EDIT_GROUPS;
        case ContentTypeEnum.CHARACTER:
            return CHARACTER_EDIT_GROUPS;
        case ContentTypeEnum.PERSON:
            return PERSON_EDIT_GROUPS;
    }
};

/** Slug of the native/original title field (the one editors translate from). */
export const getNativeTitleSlug = (
    content_type: EditContentTypeEnum,
): string | undefined => {
    switch (content_type) {
        case ContentTypeEnum.ANIME:
            return 'title_ja';
        case ContentTypeEnum.MANGA:
        case ContentTypeEnum.NOVEL:
            return 'title_original';
        case ContentTypeEnum.CHARACTER:
            return 'name_ja';
        case ContentTypeEnum.PERSON:
            return 'name_native';
    }
};

/** Whether the content lacks its native title (reviewer must verify by hand). */
export const isNativeTitleMissing = (
    content_type: EditContentTypeEnum,
    content: Record<string, unknown> | null | undefined,
) => {
    const slug = getNativeTitleSlug(content_type);

    if (!slug || !content) return false;

    const value = content[slug];

    return typeof value !== 'string' || value.trim().length === 0;
};

export const getEditParamSlugs = (
    params: Record<string, Hikka.EditParam[]>,
) => {
    return Object.values(params)
        .flat()
        .map((param) => param.slug);
};

/** Fields that are rendered as blocks need a stable key while being edited. */
export type DetailEntry = {
    id: string;
    value: string;
    content?: CharacterDetailContentArgs | null;
    url?: string | null;
    /** Hides only this value. The first value can't be hidden on its own. */
    spoiler?: boolean;
};

export type DetailValue = {
    id: string;
    key: string;
    values: DetailEntry[];
    spoiler: boolean;
    icon?: string | null;
};

export type RelationValue = {
    id: string;
    slug: string;
    related_role: string;
    character_role: string;
    spoiler: boolean;
};

export type FirstTitleValue = {
    slug: string;
    appearance_note?: string | null;
};

export type LinkValue = {
    id: string;
    text: string;
    url: string;
};

/** Links are compared and stored in the normalized form. */
export const normalizeUrl = (url: string) =>
    URL.canParse(url.trim()) ? new URL(url.trim()).href : url.trim();

/** Same limits as on the backend. */
export const isLinkUrl = (url: string) =>
    /^https?:\/\/./i.test(url.trim()) &&
    URL.canParse(url.trim()) &&
    normalizeUrl(url).length <= 2048;

/** The type of media is derived by the backend and isn't accepted back. */
const getMediaItem = ({ url, title, spoiler }: CharacterMediaArgs) => ({
    url,
    title: title.trim(),
    spoiler: Boolean(spoiler),
});

/** Values that were added but never filled in are skipped. */
export const getFilledEntries = ({ values }: DetailValue) =>
    values.filter(({ value }) => value.trim() !== '');

/** Only the link is sent, names of the title are not accepted back. */
const toApiEntry = ({ value, content, url }: DetailEntry) => ({
    value: value.trim(),
    ...(content && {
        content: { content_type: content.content_type, slug: content.slug },
    }),
    ...(url && { url }),
});

/** Extra values keep their own spoiler, it's sent only when it's set. */
const toApiExtraEntry = (entry: DetailEntry) => {
    const result = toApiEntry(entry);

    if (entry.spoiler) {
        return { ...result, spoiler: true };
    }

    return result;
};

const toApiDetail = (detail: DetailValue) => {
    const icon = getCustomDetailIcon(detail);
    const [first, ...rest] = getFilledEntries(detail);
    const extra = rest.map(toApiExtraEntry);

    return {
        key: detail.key.trim(),
        ...(first && toApiEntry(first)),
        spoiler: isDetailSpoiler(detail),
        ...(icon && { icon }),
        ...(extra.length > 0 && { extra_values: extra }),
    };
};

// Ids have to be the same on the server and on the client
const toFormDetail = (
    { key, spoiler, icon, ...detail }: CharacterDetailArgs,
    index: number,
): DetailValue => ({
    id: `loaded-${index}`,
    key,
    spoiler: Boolean(spoiler),
    icon,
    values: getDetailEntries(detail).map((entry, entryIndex) => ({
        id: `loaded-${index}-${entryIndex}`,
        value: entry.value,
        content: entry.content,
        url: entry.url,
        spoiler: Boolean(entry.spoiler),
    })),
});

/** Form value → API value. List fields keep `{ value }` items in the form. */
const toApiValue = (param: Hikka.EditParam, value: unknown) => {
    switch (param.type) {
        case 'list':
            return ((value as { value: string }[]) ?? []).map(
                (item) => item.value,
            );
        case 'document': {
            const document = trimEmptyBlocks((value as TElement[]) ?? []);

            return document.length > 0 ? document : null;
        }
        case 'details':
            // Blocks that were added but never filled in are skipped
            return ((value as DetailValue[]) ?? [])
                .filter((detail) => getFilledEntries(detail).length > 0)
                .map(toApiDetail);
        case 'relations':
            return ((value as RelationValue[]) ?? []).map(
                ({ id, ...relation }) => relation,
            );
        case 'first_title': {
            const title = value as FirstTitleValue | null;

            return title
                ? {
                      slug: title.slug,
                      appearance_note: title.appearance_note?.trim() || null,
                  }
                : null;
        }
        case 'media':
            return ((value as CharacterMediaArgs[]) ?? []).map(getMediaItem);
        case 'external':
            // The order has no meaning, the backend sorts links on its own
            return sortBy(
                ((value as LinkValue[]) ?? [])
                    .filter(({ text, url }) => text.trim() || url.trim())
                    .map(({ text, url }) => ({
                        text: text.trim(),
                        url: normalizeUrl(url),
                    })),
                ['text', 'url'],
            );
        default:
            return value ?? null;
    }
};

/** API value → form value. */
const toFormValue = (param: Hikka.EditParam, value: unknown) => {
    switch (param.type) {
        case 'list':
            return ((value as string[]) ?? []).map((item) => ({ value: item }));
        case 'media':
            return ((value as CharacterMediaArgs[]) ?? []).map(getMediaItem);
        case 'details':
            return ((value as CharacterDetailArgs[]) ?? []).map(toFormDetail);
        case 'relations':
        case 'external':
            return ((value as object[]) ?? []).map((item, index) => ({
                ...item,
                // Has to be the same on the server and on the client
                id: `loaded-${index}`,
            }));
        case 'first_title': {
            const title = value as FirstTitleValue | null;

            return title
                ? {
                      slug: title.slug,
                      appearance_note: title.appearance_note ?? '',
                  }
                : null;
        }
        case 'document':
            return value ? normalizeDocument(value as Value) : [];
        default:
            return value;
    }
};

/** Form value of the param, a typed but not added name is a part of a list. */
const getFormValue = (param: Hikka.EditParam, values: Record<string, any>) => {
    const value = values[param.slug];

    if (param.type !== 'list') {
        return value;
    }

    const items = (value as ListItem[]) ?? [];
    const draft = values[getListDraftName(param.slug)];

    return addListDraft(items, draft);
};

const getApiValues = (
    params: Record<string, Hikka.EditParam[]>,
    values: Record<string, any>,
) =>
    Object.fromEntries(
        Object.values(params)
            .flat()
            .filter((param) => param.slug in values)
            .map((param) => [
                param.slug,
                toApiValue(param, getFormValue(param, values)),
            ]),
    ) as Record<string, unknown>;

/** Body of the update request: every field of the edit. */
export const getUpdateEditBody = (
    params: Record<string, Hikka.EditParam[]>,
    values: Record<string, any>,
) => ({ after: getApiValues(params, values) });

/** Untouched empty inputs hold `null`, cleared ones hold an empty string. */
const isUnchanged = (value: unknown, initial: unknown) =>
    isEqual(value, initial) || (!value && !initial);

/**
 * Only changed fields are sent: the rich text editor may serialize an untouched
 * value differently. `base` holds the values the form was opened with, the
 * backend merges against them. Fields listed in `required` are always sent.
 */
export const getCreateEditBody = (
    params: Record<string, Hikka.EditParam[]>,
    values: Record<string, any>,
    defaults: Record<string, any>,
    required: string[] = [],
) => {
    const after = getApiValues(params, values);
    const initial = getApiValues(params, defaults);
    const base: Record<string, unknown> = {};

    for (const key of Object.keys(after)) {
        if (isUnchanged(after[key], initial[key]) && !required.includes(key)) {
            delete after[key];
            continue;
        }

        base[key] = initial[key] ?? null;
    }

    return { after, base };
};

export const NO_CHANGES_MESSAGE = 'Правка не містить змін';

/** The backend refuses an edit without changed fields. */
export const hasEditChanges = (body: { after: Record<string, unknown> }) =>
    Object.keys(body.after).length > 0;

/** Whether any rich text field still has images being uploaded. */
export const hasUploadsInProgress = (
    params: Record<string, Hikka.EditParam[]>,
    values: Record<string, any>,
) =>
    Object.values(params)
        .flat()
        .some(
            (param) =>
                param.type === 'document' &&
                hasPendingUploads((values[param.slug] as Value) ?? []),
        );

/** Form values for the given params. */
export const getParamValues = (
    params: Record<string, Hikka.EditParam[]>,
    data: Record<string, any>,
) =>
    Object.fromEntries(
        Object.values(params)
            .flat()
            .map((param) => [param.slug, toFormValue(param, data[param.slug])]),
    ) as Record<string, unknown>;

/**
 * Default values of the create / quick-edit forms: the current content mapped
 * to the shape form fields use. Characters may still have a markdown
 * description, it's converted to the document. `proposed` holds the changes of
 * the character edit that is being updated.
 */
export const getEditFormDefaults = (
    content: EditMainContent,
    params: Record<string, Hikka.EditParam[]>,
    auto: boolean,
    proposed: Record<string, any> = {},
) => {
    const data: Record<string, any> = { ...content };

    if (data.data_type === ContentTypeEnum.CHARACTER) {
        // Only an uploaded image is edited, the original one is a fallback
        data.image = data.custom_image ?? null;

        data.relations = (data.relations ?? [])
            .filter((relation: any) => !relation.derived)
            .map((relation: any) => ({
                character_role: relation.character_role,
                related_role: relation.related_role,
                slug: relation.character.slug,
                spoiler: relation.spoiler,
            }));

        if (!data.article && data.description_ua) {
            data.article = markdownToDocument(data.description_ua);
        }

        Object.assign(data, proposed);

        if (proposed.description_ua && !proposed.article) {
            data.article = markdownToDocument(proposed.description_ua);
        }
    }

    return {
        ...getParamValues(params, data),
        description: '',
        auto,
    } as Record<string, unknown> & {
        description: string;
        auto: boolean;
    };
};
