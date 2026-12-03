import { type FC, type ReactNode, useRef, useState } from 'react';

import { useStore } from '@tanstack/react-form';
import { uniqueId } from 'lodash-es';
import {
    BookOpen,
    EyeOff,
    Film,
    ImagePlus,
    Link,
    Pencil,
    Plus,
    Tags,
    TextQuote,
    Tv,
    UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';

import {
    type CharacterDetailContentEnum,
    type CharacterInfoResponse,
    ContentTypeEnum,
} from '@hikka/api';

import { useFormContext } from '@/components/form/form-context';
import { Button } from '@/components/ui/button';
import Card from '@/components/ui/card';
import {
    ResponsiveModal,
    ResponsiveModalContent,
} from '@/components/ui/responsive-modal';
import { useTitle } from '@/features/auth/hooks/use-title';
import { SearchModal } from '@/features/search';
import { cn } from '@/utils/cn';
import {
    CHARACTER_DETAILS,
    FIRST_TITLE_TYPES,
    type FirstTitleField,
    MAX_CHARACTER_DETAILS,
    MAX_CHARACTER_IMAGES,
    MAX_CHARACTER_LINKS,
    MAX_CHARACTER_RELATIONS,
    MAX_CHARACTER_VIDEOS,
} from '@/utils/constants/character';

import NativeTitleWarning from '../edit-forms/components/native-title-warning';
import type {
    DetailValue,
    LinkValue,
    RelationValue,
} from '../edit-forms/utils/edit-param-utils';
import { getListDraftName } from '../edit-forms/utils/list-draft';
import type { CharacterDetailContentArgs, CharacterMediaArgs } from '../types';
import DescriptionBlock from './blocks/description-block';
import DetailsBlock from './blocks/details-block';
import FirstAppearanceBlock from './blocks/first-appearance-block';
import GalleryBlock from './blocks/gallery-block';
import LinksBlock from './blocks/links-block';
import ListBlock from './blocks/list-block';
import MainImageBlock from './blocks/main-image-block';
import NamesBlock from './blocks/names-block';
import RelationsBlock from './blocks/relations-block';
import BlockPalette, { type PaletteGroup } from './components/block-palette';
import VideoModal from './components/video-modal';
import { useImageUpload } from './hooks/use-image-upload';
import { focusBlock, getMediaUsage } from './utils';

type Props = {
    character: CharacterInfoResponse;
    nativeTitleMissing: boolean;
    /** Blocks are always added from the modal, there is no side column. */
    compact?: boolean;
    /** Rendered under the preview. */
    children?: ReactNode;
};

type OptionalBlock = 'synonyms' | 'spoiler_names' | 'article';

type SearchResult = {
    slug: string;
    data_type: string;
};

type SearchTarget = FirstTitleField | 'relations' | 'details';

const OPTIONAL_BLOCKS: OptionalBlock[] = [
    'synonyms',
    'spoiler_names',
    'article',
];

const FIRST_TITLES: {
    field: FirstTitleField;
    title: string;
    icon: typeof Tv;
}[] = [
    { field: 'first_anime_appearance', title: 'Аніме', icon: Tv },
    { field: 'first_manga_appearance', title: 'Манґа', icon: BookOpen },
    { field: 'first_novel_appearance', title: 'Ранобе', icon: BookOpen },
];

// The modal with blocks has to be closed before the focus is moved
const MODAL_DELAY = 400;

const getSearchTypes = (target: SearchTarget): ContentTypeEnum[] => {
    switch (target) {
        case 'relations':
            return [ContentTypeEnum.CHARACTER];
        case 'details':
            return [
                ContentTypeEnum.ANIME,
                ContentTypeEnum.MANGA,
                ContentTypeEnum.NOVEL,
            ];
        default:
            return [FIRST_TITLE_TYPES[target] as ContentTypeEnum];
    }
};

/**
 * Preview of the character that is edited in place, and the list of blocks that
 * can be added to it. Must be rendered inside the form's `<form.AppForm>`.
 */
const CharacterEditor: FC<Props> = ({
    character,
    nativeTitleMissing,
    compact = false,
    children,
}) => {
    const form = useFormContext() as any;
    const values = useStore(form.store, (state: any) => state.values) as Record<
        string,
        any
    >;

    const fileRef = useRef<HTMLInputElement>(null);
    const { upload, uploading } = useImageUpload();
    const characterName = useTitle(character);

    const [paletteOpen, setPaletteOpen] = useState(false);
    const [videoOpen, setVideoOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchTarget, setSearchTarget] = useState<SearchTarget>('relations');
    // Value of the detail which gets the picked title
    const [valueTarget, setValueTarget] = useState({ detail: '', value: '' });
    const [shown, setShown] = useState<OptionalBlock[]>(() =>
        OPTIONAL_BLOCKS.filter((block) => values[block]?.length > 0),
    );

    const details = (values.details as DetailValue[]) ?? [];
    const relations = (values.relations as RelationValue[]) ?? [];
    const media = (values.media as CharacterMediaArgs[]) ?? [];
    const links = (values.external as LinkValue[]) ?? [];
    const usage = getMediaUsage(media, values.article);
    const firstTitles = FIRST_TITLES.map(({ field }) => field).filter(
        (field) => values[field],
    );

    const goTo = (block: string) =>
        focusBlock(block, paletteOpen ? MODAL_DELAY : undefined);

    const showBlock = (block: OptionalBlock) => {
        if (!shown.includes(block)) setShown([...shown, block]);
        goTo(block);
    };

    const hideBlock = (block: OptionalBlock) => {
        form.setFieldValue(block, []);

        // A name typed in a removed list must not be sent with the edit
        if (block !== 'article') {
            form.setFieldValue(getListDraftName(block), '');
        }

        setShown(shown.filter((item) => item !== block));
    };

    const addDetail = (key: string) => {
        const id = uniqueId('new-');

        form.setFieldValue('details', [
            ...details,
            {
                id,
                key,
                spoiler: false,
                values: [{ id: `${id}-value`, value: '' }],
            },
        ]);
        goTo(`detail-${id}`);
    };

    const addRelation = (slug: string) => {
        if (slug === character.slug) {
            toast.error('Персонаж не може бути повʼязаний із самим собою');
            return;
        }

        const id = uniqueId('new-');

        form.setFieldValue('relations', [
            ...relations,
            { id, slug, related_role: '', character_role: '', spoiler: false },
        ]);
        focusBlock(`relation-${id}`, MODAL_DELAY);
    };

    const addVideo = (url: string) => {
        form.setFieldValue('media', [
            ...media,
            { url, title: '', spoiler: false },
        ]);
        focusBlock(`video-${url}`, MODAL_DELAY);
    };

    const addLink = () => {
        const id = uniqueId('new-');

        form.setFieldValue('external', [...links, { id, text: '', url: '' }]);
        goTo(`link-${id}`);
    };

    const setFirstTitle = (field: FirstTitleField, slug: string) => {
        const isSame = values[field]?.slug === slug;

        // Episode or chapter of another title makes no sense
        if (!isSame) form.setFieldValue(field, { slug, appearance_note: '' });
        focusBlock(field, MODAL_DELAY);
    };

    const openSearch = (target: SearchTarget) => {
        setSearchTarget(target);
        setSearchOpen(true);
    };

    const pickTitle = (detail: string, value: string) => {
        setValueTarget({ detail, value });
        openSearch('details');
    };

    const setValueTitle = (content: CharacterDetailContentArgs) => {
        form.setFieldValue(
            'details',
            details.map((detail) =>
                detail.id === valueTarget.detail
                    ? {
                          ...detail,
                          values: detail.values.map((entry) =>
                              entry.id === valueTarget.value
                                  ? { ...entry, content, url: null }
                                  : entry,
                          ),
                      }
                    : detail,
            ),
        );
        focusBlock(`value-${valueTarget.value}`, MODAL_DELAY);
    };

    const handleSearch = ({ slug, data_type }: SearchResult) => {
        if (searchTarget === 'relations') {
            addRelation(slug);
            return;
        }

        if (searchTarget === 'details') {
            setValueTitle({
                content_type: data_type as CharacterDetailContentEnum,
                slug,
            });
            return;
        }

        setFirstTitle(searchTarget, slug);
    };

    const groups: PaletteGroup[] = [
        {
            title: 'Основне',
            items: [
                {
                    title: 'Синоніми',
                    icon: Tags,
                    added: shown.includes('synonyms'),
                    onClick: () => showBlock('synonyms'),
                },
                {
                    title: 'Імена-спойлери',
                    icon: EyeOff,
                    added: shown.includes('spoiler_names'),
                    onClick: () => showBlock('spoiler_names'),
                },
                {
                    title: 'Опис',
                    icon: TextQuote,
                    added: shown.includes('article'),
                    onClick: () => showBlock('article'),
                },
            ],
        },
        {
            title: 'Деталі',
            items: [
                ...CHARACTER_DETAILS.map(({ key, icon }) => {
                    const existing = details.find(
                        (detail) =>
                            detail.key.trim().toLowerCase() ===
                            key.toLowerCase(),
                    );

                    return {
                        title: key,
                        icon,
                        added: Boolean(existing),
                        disabled:
                            !existing &&
                            details.length >= MAX_CHARACTER_DETAILS,
                        onClick: () =>
                            existing
                                ? goTo(`detail-${existing.id}`)
                                : addDetail(key),
                    };
                }),
                {
                    title: 'Власне поле',
                    icon: Pencil,
                    disabled: details.length >= MAX_CHARACTER_DETAILS,
                    onClick: () => addDetail(''),
                },
            ],
        },
        {
            title: 'Перша поява',
            items: FIRST_TITLES.map(({ field, title, icon }) => ({
                title,
                icon,
                added: Boolean(values[field]),
                onClick: () =>
                    values[field] ? goTo(field) : openSearch(field),
            })),
        },
        {
            title: 'Звʼязки',
            items: [
                {
                    title: 'Персонаж',
                    icon: UserPlus,
                    disabled: relations.length >= MAX_CHARACTER_RELATIONS,
                    onClick: () => openSearch('relations'),
                },
            ],
        },
        {
            title: 'Повʼязані медіа',
            items: [
                {
                    title: 'Зображення',
                    icon: ImagePlus,
                    disabled: uploading || usage.images >= MAX_CHARACTER_IMAGES,
                    onClick: () => fileRef.current?.click(),
                },
                {
                    title: 'Відео з YouTube',
                    icon: Film,
                    disabled: usage.videos >= MAX_CHARACTER_VIDEOS,
                    onClick: () => setVideoOpen(true),
                },
            ],
        },
        {
            title: 'Примітки',
            items: [
                {
                    title: 'Примітки',
                    icon: Link,
                    disabled: links.length >= MAX_CHARACTER_LINKS,
                    onClick: addLink,
                },
            ],
        },
    ];

    const modalGroups = groups.map((group) => ({
        ...group,
        items: group.items.map((item) => ({
            ...item,
            onClick: () => {
                item.onClick();
                setPaletteOpen(false);
            },
        })),
    }));

    return (
        <div
            className={cn(
                'grid grid-cols-1 gap-x-10 gap-y-6',
                !compact && 'lg:grid-cols-[1fr_25%]',
            )}
        >
            <div className="flex min-w-0 flex-col gap-6">
                <Card
                    data-character-preview
                    className="-mx-4 gap-6 rounded-none border-x-0 md:mx-0 md:rounded-lg md:border-x"
                >
                    {nativeTitleMissing && <NativeTitleWarning />}
                    <div className="flex flex-col gap-6 sm:flex-row">
                        <MainImageBlock
                            originalImage={character.original_image}
                        />
                        <div className="flex min-w-0 flex-1 flex-col gap-6">
                            <NamesBlock />
                            {shown.includes('synonyms') && (
                                <ListBlock
                                    slug="synonyms"
                                    title="Синоніми"
                                    placeholder="Введіть новий синонім"
                                    onRemove={() => hideBlock('synonyms')}
                                />
                            )}
                            {shown.includes('spoiler_names') && (
                                <ListBlock
                                    slug="spoiler_names"
                                    title="Імена-спойлери"
                                    placeholder="Введіть імʼя, яке є спойлером"
                                    onRemove={() => hideBlock('spoiler_names')}
                                />
                            )}
                        </div>
                    </div>
                    <DetailsBlock onPickTitle={pickTitle} />
                    {shown.includes('article') && (
                        <DescriptionBlock
                            onRemove={() => hideBlock('article')}
                        />
                    )}
                    <FirstAppearanceBlock
                        fields={firstTitles}
                        onReplace={openSearch}
                    />
                    <RelationsBlock
                        characterName={characterName}
                        derived={character.relations.filter(
                            (relation) => relation.derived,
                        )}
                    />
                    <GalleryBlock uploading={uploading} />
                    <LinksBlock />
                    <Button
                        variant="outline"
                        size="md"
                        className={cn('w-full', !compact && 'lg:hidden')}
                        onClick={() => setPaletteOpen(true)}
                    >
                        <Plus className="size-4" />
                        Додати блок
                    </Button>
                </Card>
                {children}
            </div>

            {!compact && (
                <Card className="hidden self-start lg:sticky lg:top-20 lg:flex lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
                    <h5>Додати блок</h5>
                    <BlockPalette groups={groups} />
                </Card>
            )}

            <ResponsiveModal open={paletteOpen} onOpenChange={setPaletteOpen}>
                <ResponsiveModalContent title="Додати блок">
                    <div className="-m-4 max-h-[70dvh] overflow-y-auto p-4">
                        <BlockPalette groups={modalGroups} />
                    </div>
                </ResponsiveModalContent>
            </ResponsiveModal>

            <VideoModal
                open={videoOpen}
                usedUrls={media.map(({ url }) => url)}
                onAdd={addVideo}
                onClose={() => setVideoOpen(false)}
            />

            <SearchModal
                key={searchTarget}
                open={searchOpen}
                onOpenChange={setSearchOpen}
                content_type={getSearchTypes(searchTarget)[0]}
                allowedTypes={getSearchTypes(searchTarget)}
                onClick={(content) => handleSearch(content as SearchResult)}
                type="button"
                disableHotkey
            />

            <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(event) => {
                    upload(Array.from(event.target.files ?? []));
                    event.target.value = '';
                }}
            />
        </div>
    );
};

export default CharacterEditor;
