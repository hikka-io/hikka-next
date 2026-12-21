import {
    BicepsFlexed,
    Briefcase,
    Cake,
    CalendarClock,
    CircleUserRound,
    Dna,
    HeartPulse,
    type LucideIcon,
    MapPin,
    Ruler,
    Users,
    WandSparkles
} from 'lucide-react';

import { DEFAULT_DETAIL_ICON, DETAIL_ICONS } from './detail-icons';

// Both are shared by the gallery and the description
export const MAX_CHARACTER_IMAGES = 20;
export const MAX_CHARACTER_VIDEOS = 20;
export const MAX_CHARACTER_RELATIONS = 20;
export const MAX_CHARACTER_DETAILS = 50;
export const MAX_DETAIL_VALUES = 20;
export const MAX_CHARACTER_LINKS = 20;

type DetailSuggestion = {
    key: string;
    icon: LucideIcon;
    placeholder?: string;
    values?: string[];
    /** The value is always hidden, whatever the spoiler flag says. */
    alwaysSpoiler?: boolean;
};

/** Commonly used details. These are only hints, any other key can be used. */
export const CHARACTER_DETAILS: DetailSuggestion[] = [
    {
        key: 'Стать',
        icon: CircleUserRound,
        values: ['Чоловік', 'Жінка'],
    },
    { key: 'Зріст', icon: Ruler, placeholder: '160 см' },
    {
        key: 'Вид',
        icon: Dna,
        placeholder: "Людина або інші фентезійні види",
        values: [
            'Людина',
            'Ельф',
            'Дворф',
            'Гном',
            'Фея',
            'Оні',
            'Дракон',
            'Звіролюдина',
            'Вампір',
            'Демон',
            'Божество',
            'Мертвець',
            'Дух/Примара',
            'Сукуб/Інкуб',
        ],
    },
    { key: 'Вік', icon: CalendarClock, placeholder: '16–17 років' },
    { key: 'День народження', icon: Cake, placeholder: '10 лютого 20хх року' },
    { key: 'Місце народження', icon: MapPin, placeholder: 'Токіо, Японія' },
    { key: 'Магія', icon: WandSparkles, placeholder: 'Чарунки та заклинання...' },
    { key: 'Здібності', icon: BicepsFlexed, placeholder: 'Телекінез, політ...' },
    { key: 'Діяльність', icon: Briefcase, placeholder: 'Місце роботи...' },
    {
        key: 'Приналежність до групи',
        icon: Users,
        placeholder: 'Організація, клан...',
    },
    {
        key: 'Статус наприкінці історії',
        icon: HeartPulse,
        values: ['Живий', 'Жива', 'Мертвий', 'Мертва', 'Невідомо'],
        placeholder: 'Персонаж вижив, здійснив мрію чи отримав титул...',
        alwaysSpoiler: true,
    },
];

const isSameKey = (first: string, second: string) =>
    first.trim().toLowerCase() === second.trim().toLowerCase();

export const getDetailSuggestion = (key: string) =>
    CHARACTER_DETAILS.find((detail) => isSameKey(detail.key, key));

type DetailIcon = {
    key: string;
    icon?: string | null;
};

/** Name of the icon to save: it can be changed only for custom details. */
export const getCustomDetailIcon = ({ key, icon }: DetailIcon) => {
    if (!icon || icon === DEFAULT_DETAIL_ICON || getDetailSuggestion(key)) {
        return undefined;
    }

    return icon;
};

export const getDetailIcon = ({ key, icon }: DetailIcon): LucideIcon =>
    getDetailSuggestion(key)?.icon ??
    DETAIL_ICONS[icon ?? DEFAULT_DETAIL_ICON]?.icon ??
    DETAIL_ICONS[DEFAULT_DETAIL_ICON].icon;

export const isDetailSpoiler = (detail: { key: string; spoiler?: boolean; }) =>
    Boolean(getDetailSuggestion(detail.key)?.alwaysSpoiler || detail.spoiler);

type DetailEntry<Content> = {
    value: string;
    content?: Content | null;
    url?: string | null;
    /** Only extra values are hidden one by one, the first one never is. */
    spoiler?: boolean;
};

/** All values of the detail: the first one is stored in the detail itself. */
export const getDetailEntries = <Content>({
    value,
    content,
    url,
    extra_values,
}: DetailEntry<Content> & {
    extra_values?: DetailEntry<Content>[];
}): DetailEntry<Content>[] => [
        { value, content, url },
        ...(extra_values ?? []),
    ];

/** Commonly used roles of one character for another, any text can be used. */
export const CHARACTER_ROLES = [
    'Друг',
    'Подруга',
    'Старший брат',
    'Старша сестра',
    'Молодший брат',
    'Молодша сестра',
    'Батько',
    'Мати',
    'Син',
    'Донька',
    'Чоловік',
    'Дружина',
    'Наставник',
    'Наставниця',
    'Учень',
    'Учениця',
    'Суперник',
    'Суперниця',
    'Ворог',
];

export const FIRST_TITLE_TYPES = {
    first_anime_appearance: 'anime',
    first_manga_appearance: 'manga',
    first_novel_appearance: 'novel',
} as const;

export type FirstTitleField = keyof typeof FIRST_TITLE_TYPES;

export const FIRST_TITLE_PLACEHOLDERS: Record<FirstTitleField, string> = {
    first_anime_appearance: 'Номер або назва епізоду, як був представлений...',
    first_manga_appearance: 'Номер або назва розділу, як був представлений...',
    first_novel_appearance: 'Номер або назва розділу, як був представлений...',
};
