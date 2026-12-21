import type {
    AnimeResponse,
    CharacterDetailContentEnum,
    CharacterResponse,
    MangaResponse,
    NovelResponse,
    PersonResponse,
} from '@hikka/api';

/**
 * Editable main content union — `@hikka/api` emits no named alias for it, so we
 * reconstruct it. Mirrors the `content` member of the generated `EditResponse`.
 */
export type EditMainContent =
    | AnimeResponse
    | MangaResponse
    | NovelResponse
    | PersonResponse
    | CharacterResponse;

export type EditParamType =
    | 'input'
    | 'markdown'
    | 'list'
    | 'document'
    | 'details'
    | 'first_title'
    | 'relations'
    | 'media'
    | 'image'
    | 'external';

export type EditParam = {
    title: string;
    slug: string;
    placeholder?: string;
    type: EditParamType;
    /** Shown only in the edits which already have this field. */
    legacy?: boolean;
};

export type AnimeEditParams = {
    title_ua?: string;
    title_en?: string;
    title_ja?: string;
    synopsis_en?: string;
    synopsis_ua?: string;
    synonyms?: {
        value: string;
    }[];
};

export type MangaEditParams = {
    title_ua?: string;
    title_en?: string;
    title_original?: string;
    synopsis_en?: string;
    synopsis_ua?: string;
    synonyms?: {
        value: string;
    }[];
};

export type NovelEditParams = {
    title_ua?: string;
    title_en?: string;
    title_original?: string;
    synopsis_en?: string;
    synopsis_ua?: string;
    synonyms?: {
        value: string;
    }[];
};

export type CharacterEditParams = {
    name_ua: string;
    name_en: string;
    name_ja: string;
    description_ua: string;
    article: string;
    main_image_title: string;
    image: string;
    spoiler_names: string;
    first_anime_appearance: string;
    first_manga_appearance: string;
    first_novel_appearance: string;
    relations: string;
    details: string;
    media: string;
    external: string;
};

export type PersonEditParams = {
    name_ua: string;
    name_en: string;
    name_native: string;
};

/** Values of the character edit, the API types `before` and `after` as any. */
export type CharacterDetailContentArgs = {
    content_type: CharacterDetailContentEnum;
    slug: string;
};

export type CharacterDetailValueArgs = {
    value: string;
    content?: CharacterDetailContentArgs | null;
    url?: string | null;
    /** Only this value is hidden, it's stored for extra values only. */
    spoiler?: boolean;
};

export type CharacterDetailArgs = CharacterDetailValueArgs & {
    key: string;
    spoiler?: boolean;
    icon?: string | null;
    extra_values?: CharacterDetailValueArgs[];
};

export type CharacterMediaArgs = {
    url: string;
    title: string;
    spoiler?: boolean;
};

export type CharacterRelationArgs = {
    slug: string;
    related_role: string;
    character_role: string;
    spoiler?: boolean;
};

export type CharacterExternalArgs = {
    text: string;
    url: string;
};
