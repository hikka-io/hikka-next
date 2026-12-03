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
