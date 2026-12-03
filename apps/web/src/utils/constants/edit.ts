import type { EditStatusEnum } from '@hikka/api';

// Public Cloudflare Turnstile site key used by the edit create/update captcha.
export const TURNSTILE_SITE_KEY = '0x4AAAAAAANXs8kaCqjo_FLF';

export const ANIME_EDIT_PARAMS: Record<string, Hikka.EditParam[]> = {
    title: [
        {
            slug: 'title_ua',
            title: 'Українською',
            placeholder: 'Введіть назву українською',
            type: 'input',
        },
        {
            slug: 'title_en',
            title: 'Англійською',
            placeholder: 'Введіть назву англійською',
            type: 'input',
        },
        {
            slug: 'title_ja',
            title: 'Японською',
            placeholder: 'Введіть назву японською',
            type: 'input',
        },
    ],

    synopsis: [
        {
            slug: 'synopsis_ua',
            title: 'Українською',
            placeholder: 'Введіть опис українською',
            type: 'markdown',
        },
        {
            slug: 'synopsis_en',
            title: 'Англійською',
            placeholder: 'Введіть опис англійською',
            type: 'markdown',
        },
    ],
    synonyms: [
        {
            slug: 'synonyms',
            title: 'Синонім',
            placeholder: 'Введіть новий синонім',
            type: 'list',
        },
    ],
};

export const ANIME_EDIT_GROUPS: Record<string, string> = {
    title: 'Назва',
    synopsis: 'Опис',
    synonyms: 'Синоніми',
};

export const MANGA_EDIT_PARAMS: Record<string, Hikka.EditParam[]> = {
    title: [
        {
            slug: 'title_ua',
            title: 'Українською',
            placeholder: 'Введіть назву українською',
            type: 'input',
        },
        {
            slug: 'title_en',
            title: 'Англійською',
            placeholder: 'Введіть назву англійською',
            type: 'input',
        },
        {
            slug: 'title_original',
            title: 'Оригінальна',
            placeholder: 'Введіть оригінальну назву',
            type: 'input',
        },
    ],

    synopsis: [
        {
            slug: 'synopsis_ua',
            title: 'Українською',
            placeholder: 'Введіть опис українською',
            type: 'markdown',
        },
        {
            slug: 'synopsis_en',
            title: 'Англійською',
            placeholder: 'Введіть опис англійською',
            type: 'markdown',
        },
    ],
    synonyms: [
        {
            slug: 'synonyms',
            title: 'Синонім',
            placeholder: 'Введіть новий синонім',
            type: 'list',
        },
    ],
};

export const MANGA_EDIT_GROUPS: Record<string, string> = {
    title: 'Назва',
    synopsis: 'Опис',
    synonyms: 'Синоніми',
};

export const NOVEL_EDIT_PARAMS: Record<string, Hikka.EditParam[]> = {
    title: [
        {
            slug: 'title_ua',
            title: 'Українською',
            placeholder: 'Введіть назву українською',
            type: 'input',
        },
        {
            slug: 'title_en',
            title: 'Англійською',
            placeholder: 'Введіть назву англійською',
            type: 'input',
        },
        {
            slug: 'title_original',
            title: 'Оригінальна',
            placeholder: 'Введіть оригінальну назву',
            type: 'input',
        },
    ],

    synopsis: [
        {
            slug: 'synopsis_ua',
            title: 'Українською',
            placeholder: 'Введіть опис українською',
            type: 'markdown',
        },
        {
            slug: 'synopsis_en',
            title: 'Англійською',
            placeholder: 'Введіть опис англійською',
            type: 'markdown',
        },
    ],
    synonyms: [
        {
            slug: 'synonyms',
            title: 'Синонім',
            placeholder: 'Введіть новий синонім',
            type: 'list',
        },
    ],
};

export const NOVEL_EDIT_GROUPS: Record<string, string> = {
    title: 'Назва',
    synopsis: 'Опис',
    synonyms: 'Синоніми',
};

export const EDIT_PARAMS: Record<
    | keyof Hikka.AnimeEditParams
    | keyof Hikka.MangaEditParams
    | keyof Hikka.NovelEditParams
    | keyof Hikka.CharacterEditParams
    | keyof Hikka.PersonEditParams,
    string
> = {
    name_ua: 'Імʼя UA',
    name_en: 'Імʼя EN',
    name_ja: 'Імʼя JA',
    description_ua: 'Опис UA',
    synonyms: 'Синоніми',
    title_ua: 'Назва UA',
    title_en: 'Назва EN',
    title_ja: 'Назва JA',
    title_original: 'Назва JA',
    synopsis_ua: 'Опис UA',
    synopsis_en: 'Опис EN',
    name_native: 'Оригінальна назва',
    article: 'Опис',
    spoiler_names: 'Імена-спойлери',
    first_anime_appearance: 'Перша поява в аніме',
    first_manga_appearance: 'Перша поява в манзі',
    first_novel_appearance: 'Перша поява в ранобе',
    relations: 'Звʼязки',
    details: 'Деталі',
    media: 'Повʼязані медіа',
    external: 'Примітки',
    image: 'Основне зображення',
    // Doesn't exist anymore, but old edits may have it
    main_image_title: 'Назва основного зображення',
};

export const CHARACTER_EDIT_PARAMS: Record<string, Hikka.EditParam[]> = {
    title: [
        {
            slug: 'name_ua',
            title: 'Українською',
            placeholder: 'Введіть імʼя українською',
            type: 'input',
        },
        {
            slug: 'name_en',
            title: 'Англійською',
            placeholder: 'Введіть імʼя англійською',
            type: 'input',
        },
        {
            slug: 'name_ja',
            title: 'Японською',
            placeholder: 'Введіть імʼя японською',
            type: 'input',
        },
    ],

    synonyms: [
        {
            slug: 'synonyms',
            title: 'Синонім',
            placeholder: 'Введіть новий синонім',
            type: 'list',
        },
        {
            slug: 'spoiler_names',
            title: 'Імʼя-спойлер',
            placeholder: 'Введіть імʼя, яке є спойлером',
            type: 'list',
        },
    ],

    description: [
        {
            slug: 'article',
            title: 'Опис',
            placeholder: 'Введіть опис персонажа',
            type: 'document',
        },
        {
            slug: 'description_ua',
            title: 'Українською',
            placeholder: 'Введіть опис українською',
            type: 'markdown',
            legacy: true,
        },
    ],

    details: [
        {
            slug: 'details',
            title: 'Деталі',
            type: 'details',
        },
    ],

    first: [
        {
            slug: 'first_anime_appearance',
            title: 'Аніме',
            type: 'first_title',
        },
        {
            slug: 'first_manga_appearance',
            title: 'Манґа',
            type: 'first_title',
        },
        {
            slug: 'first_novel_appearance',
            title: 'Ранобе',
            type: 'first_title',
        },
    ],

    relations: [
        {
            slug: 'relations',
            title: 'Звʼязки',
            type: 'relations',
        },
    ],

    media: [
        {
            slug: 'media',
            title: 'Повʼязані медіа',
            type: 'media',
        },
    ],

    external: [
        {
            slug: 'external',
            title: 'Примітки',
            type: 'external',
        },
    ],

    image: [
        {
            slug: 'image',
            title: 'Основне зображення',
            type: 'image',
        },
    ],
};

export const CHARACTER_EDIT_GROUPS: Record<string, string> = {
    title: 'Імʼя',
    image: 'Основне зображення',
    synonyms: 'Синоніми',
    description: 'Опис',
    details: 'Деталі',
    first: 'Перша поява',
    relations: 'Звʼязки',
    media: 'Повʼязані медіа',
    external: 'Примітки',
};

export const PERSON_EDIT_PARAMS: Record<string, Hikka.EditParam[]> = {
    title: [
        {
            slug: 'name_ua',
            title: 'Українською',
            placeholder: 'Введіть імʼя українською',
            type: 'input',
        },
        {
            slug: 'name_en',
            title: 'Англійською',
            placeholder: 'Введіть імʼя англійською',
            type: 'input',
        },
        {
            slug: 'name_native',
            title: 'Оригінальна',
            placeholder: 'Введіть оригінальне імʼя',
            type: 'input',
        },
    ],

    synonyms: [
        {
            slug: 'synonyms',
            title: 'Синонім',
            placeholder: 'Введіть новий синонім',
            type: 'list',
        },
    ],
};

export const PERSON_EDIT_GROUPS: Record<string, string> = {
    title: 'Імʼя',
    synonyms: 'Синоніми',
};
export const EDIT_STATUS: Hikka.FilterProperty<EditStatusEnum> = {
    pending: {
        title_ua: 'На Розгляді',
        title_en: 'Pending',
    },
    accepted: {
        title_ua: 'Прийнято',
        title_en: 'Accepted',
    },
    denied: {
        title_ua: 'Відхилено',
        title_en: 'Denied',
    },
    closed: {
        title_ua: 'Закрито',
        title_en: 'Closed',
    },
};
