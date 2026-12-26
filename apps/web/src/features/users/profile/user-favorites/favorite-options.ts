import { ContentTypeEnum, type FavouriteContentTypeEnum } from '@hikka/api';
import { CONTENT_TYPES } from '@hikka/core';

import { CONTENT_TYPE_ICONS } from '@/components/icons/content-type-icons';
import type { ChipTabOption } from '@/components/ui/chip-tabs';

export const FAVORITE_OPTIONS: ChipTabOption<FavouriteContentTypeEnum>[] = [
    {
        label: CONTENT_TYPES[ContentTypeEnum.ANIME].plural,
        value: ContentTypeEnum.ANIME,
        icon: CONTENT_TYPE_ICONS[ContentTypeEnum.ANIME],
    },
    {
        label: CONTENT_TYPES[ContentTypeEnum.MANGA].plural,
        value: ContentTypeEnum.MANGA,
        icon: CONTENT_TYPE_ICONS[ContentTypeEnum.MANGA],
    },
    {
        label: CONTENT_TYPES[ContentTypeEnum.NOVEL].plural,
        value: ContentTypeEnum.NOVEL,
        icon: CONTENT_TYPE_ICONS[ContentTypeEnum.NOVEL],
    },
    {
        label: CONTENT_TYPES[ContentTypeEnum.CHARACTER].plural,
        value: ContentTypeEnum.CHARACTER,
        icon: CONTENT_TYPE_ICONS[ContentTypeEnum.CHARACTER],
    },
    {
        label: CONTENT_TYPES[ContentTypeEnum.PERSON].plural,
        value: ContentTypeEnum.PERSON,
        icon: CONTENT_TYPE_ICONS[ContentTypeEnum.PERSON],
    },
    {
        label: CONTENT_TYPES[ContentTypeEnum.COLLECTION].plural,
        value: ContentTypeEnum.COLLECTION,
        icon: CONTENT_TYPE_ICONS[ContentTypeEnum.COLLECTION],
    },
];
