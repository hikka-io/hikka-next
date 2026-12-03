import { type FC, type ReactNode, useMemo, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { characterInfoOptions, type EditResponse } from '@hikka/api';

import PosterCard from '@/components/content-card/poster-card';
import VideoBadge from '@/components/content-card/video-badge';
import DeletedImagePlaceholder from '@/components/deleted-image-placeholder';
import { DeletedImagesContext } from '@/components/plate/editor/deleted-images-context';
import Card from '@/components/ui/card';
import Spinner from '@/components/ui/spinner';
import { useTitle } from '@/features/auth/hooks/use-title';
import { isDetailSpoiler } from '@/utils/constants/character';
import { CHARACTER_EDIT_GROUPS, EDIT_PARAMS } from '@/utils/constants/edit';
import { getMediaImage, getYouTubeUrl } from '@/utils/youtube';

import ContentLabel from '../character-editor/components/content-label';
import { useContentLabel } from '../character-editor/hooks/use-content-label';
import type {
    CharacterExternalArgs,
    CharacterMediaArgs,
    CharacterRelationArgs,
} from '../types';
import BlockRow from './block-row';
import DetailValue from './detail-value';
import DiffRow from './diff-row';
import DiffValue from './diff-value';
import { getItemSpoilerChange, groupBlocks } from './spoiler-change';
import { type DiffItem, DiffStatus } from './types';
import { useEditDiff } from './use-edit-diff';

type Props = {
    edit: EditResponse;
};

const getChanged = <T,>(rows: DiffItem<T>[]) =>
    rows.filter(({ status }) => status !== DiffStatus.UNCHANGED);

/** Whether the item of one version is a spoiler; missing items are not. */
const isItemSpoiler = (item?: { spoiler?: boolean } | null) =>
    Boolean(item?.spoiler);

const isDetailItemSpoiler = (
    detail?: { key: string; spoiler?: boolean } | null,
) => {
    if (!detail) {
        return false;
    }

    return isDetailSpoiler(detail);
};

/** Main image is always shown on both sides, an empty one is the original. */
const getImageStatus = (status: DiffStatus) => {
    if (status === DiffStatus.UNCHANGED) {
        return status;
    }

    return DiffStatus.CHANGED;
};

/** Deleted image in the size of the poster card. */
const DeletedPoster: FC<{ title?: string }> = ({ title }) => (
    <div className="flex w-28 flex-col gap-2">
        <DeletedImagePlaceholder className="aspect-[0.7]" />
        {title && <span className="break-words text-sm">{title}</span>}
    </div>
);

const ImageValue: FC<{ url: string | null; slug: string }> = ({
    url,
    slug,
}) => {
    // Uploaded image which can't be loaded was deleted
    const [failed, setFailed] = useState(false);
    const { data: character } = useQuery({
        ...characterInfoOptions({ path: { slug } }),
        enabled: !url,
    });

    if (url && failed) {
        return (
            <div data-diff-image="custom">
                <DeletedPoster />
            </div>
        );
    }

    if (url) {
        return (
            <PosterCard
                image={url}
                imagePreset="cardSm"
                className="w-28"
                imageProps={{ onFailed: () => setFailed(true) }}
                data-diff-image="custom"
            />
        );
    }

    return (
        <div className="flex flex-col gap-2" data-diff-image="original">
            <PosterCard
                image={character?.original_image ?? ''}
                imagePreset="cardSm"
                className="w-28"
            />
            <span className="text-muted-foreground text-xs">
                Оригінальне зображення
            </span>
        </div>
    );
};

const FieldValue: FC<{ field: string; value: unknown; slug: string }> = ({
    field,
    value,
    slug,
}) => {
    if (field === 'image') {
        return (
            <ImageValue url={(value as string | null) ?? null} slug={slug} />
        );
    }

    return <DiffValue field={field} value={value} />;
};

const Section: FC<{ title: string; children: ReactNode }> = ({
    title,
    children,
}) => (
    <Card className="-mx-4 rounded-none border-x-0 md:mx-0 md:rounded-lg md:border-x">
        <h5>{title}</h5>
        <div className="flex flex-col gap-3">{children}</div>
    </Card>
);

const MediaValue: FC<{
    item?: CharacterMediaArgs | null;
}> = ({ item }) => {
    // Uploaded image which can't be loaded was deleted
    const [failed, setFailed] = useState(false);

    if (!item) return null;

    const isVideo = Boolean(getYouTubeUrl(item.url));

    if (failed && !isVideo) {
        return <DeletedPoster title={item.title} />;
    }

    return (
        <div className="flex flex-col gap-2">
            <PosterCard
                key={String(item.spoiler)}
                image={getMediaImage(item.url)}
                title={item.title}
                imagePreset="cardSm"
                className="w-28"
                imageBlur={item.spoiler}
                titleBlur={item.spoiler}
                imageProps={{ onFailed: () => setFailed(true) }}
            >
                {isVideo && <VideoBadge />}
            </PosterCard>
        </div>
    );
};

const RelationRoles: FC<{
    relation: CharacterRelationArgs;
    characterName: string;
}> = ({ relation, characterName }) => {
    const { title } = useContentLabel(relation.slug, 'character');

    return (
        <ContentLabel slug={relation.slug} content_type="character">
            <span className="break-words text-muted-foreground text-xs">
                «{title}» для «{characterName}»: {relation.related_role}
            </span>
            <span className="break-words text-muted-foreground text-xs">
                «{characterName}» для «{title}»: {relation.character_role}
            </span>
        </ContentLabel>
    );
};

const RelationValue: FC<{
    relation?: CharacterRelationArgs | null;
    characterName: string;
}> = ({ relation, characterName }) => {
    if (!relation) return null;

    return <RelationRoles relation={relation} characterName={characterName} />;
};

const LinkValue: FC<{ link?: CharacterExternalArgs | null }> = ({ link }) => {
    if (!link) return null;

    return (
        <div className="flex min-w-0 flex-col gap-1 text-sm">
            <span className="break-words">{link.text}</span>
            <a
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="break-all text-muted-foreground text-xs hover:underline"
            >
                {link.url}
            </a>
        </div>
    );
};

/** Items are compared by key, so moved ones look the same on both sides. */
const OrderNote: FC<{ rows: unknown[]; changed: unknown[] }> = ({
    rows,
    changed,
}) => {
    if (rows.length === 0 || changed.length > 0) return null;

    return (
        <p className="text-muted-foreground text-sm">Змінено лише порядок</p>
    );
};

/** Git-like comparison of the current character with the proposed version. */
const EditDiff: FC<Props> = ({ edit }) => {
    const characterName = useTitle(edit.content);
    const { diff, isLoading, isOutdated } = useEditDiff(edit);
    const blocks = useMemo(() => groupBlocks(diff.blocks), [diff]);

    if (isLoading) {
        return <Spinner />;
    }

    const media = getChanged(diff.media);
    const links = getChanged(diff.external);
    const details = getChanged(diff.details);
    const relations = getChanged(diff.relations);
    const isEmpty = Object.values(diff).every((rows) => rows.length === 0);

    return (
        <DeletedImagesContext.Provider value={true}>
            <div className="flex flex-col gap-6" data-edit-diff>
                <div className="hidden grid-cols-2 gap-2 text-muted-foreground text-sm md:grid">
                    <span>Поточна версія</span>
                    <span>Нова версія</span>
                </div>
                {isOutdated && (
                    <p className="text-muted-foreground text-sm">
                        Не вдалося завантажити поточну версію персонажа, тому
                        правка порівнюється з версією, з якої її було створено
                    </p>
                )}
                {isEmpty && (
                    <p className="text-muted-foreground text-sm">
                        Немає відмінностей від поточної версії
                    </p>
                )}
                {diff.fields.length > 0 && (
                    <Section title="Поля">
                        {diff.fields.map((row) => (
                            <DiffRow
                                key={row.field}
                                status={
                                    row.field === 'image'
                                        ? getImageStatus(row.status)
                                        : row.status
                                }
                                title={
                                    EDIT_PARAMS[
                                        row.field as keyof typeof EDIT_PARAMS
                                    ]
                                }
                                current={
                                    <FieldValue
                                        field={row.field}
                                        value={row.current}
                                        slug={edit.content.slug}
                                    />
                                }
                                proposed={
                                    <FieldValue
                                        field={row.field}
                                        value={row.proposed}
                                        slug={edit.content.slug}
                                    />
                                }
                            />
                        ))}
                    </Section>
                )}
                {diff.details.length > 0 && (
                    <Section title={CHARACTER_EDIT_GROUPS.details}>
                        <OrderNote rows={diff.details} changed={details} />
                        {details.map((row) => {
                            const { current, proposed } = row;
                            const key = (proposed ?? current)?.key;

                            return (
                                <DiffRow
                                    key={key}
                                    status={row.status}
                                    title={key}
                                    spoilerChange={getItemSpoilerChange(
                                        current,
                                        proposed,
                                    )}
                                    currentSpoiler={isDetailItemSpoiler(
                                        current,
                                    )}
                                    proposedSpoiler={isDetailItemSpoiler(
                                        proposed,
                                    )}
                                    current={<DetailValue detail={current} />}
                                    proposed={<DetailValue detail={proposed} />}
                                />
                            );
                        })}
                    </Section>
                )}
                {blocks.length > 0 && (
                    <Section title={CHARACTER_EDIT_GROUPS.description}>
                        {blocks.map((group, index) => (
                            <BlockRow key={index} group={group} />
                        ))}
                    </Section>
                )}
                {diff.media.length > 0 && (
                    <Section title={CHARACTER_EDIT_GROUPS.media}>
                        <OrderNote rows={diff.media} changed={media} />
                        {media.map((row) => {
                            const { current, proposed } = row;

                            return (
                                <DiffRow
                                    key={(proposed ?? current)?.url}
                                    status={row.status}
                                    spoilerChange={getItemSpoilerChange(
                                        current,
                                        proposed,
                                    )}
                                    currentSpoiler={isItemSpoiler(current)}
                                    proposedSpoiler={isItemSpoiler(proposed)}
                                    current={<MediaValue item={current} />}
                                    proposed={<MediaValue item={proposed} />}
                                />
                            );
                        })}
                    </Section>
                )}
                {diff.relations.length > 0 && (
                    <Section title={CHARACTER_EDIT_GROUPS.relations}>
                        <OrderNote rows={diff.relations} changed={relations} />
                        {relations.map((row) => {
                            const { current, proposed } = row;
                            const item = proposed ?? current;

                            return (
                                <DiffRow
                                    key={`${item?.slug}-${item?.related_role}`}
                                    status={row.status}
                                    spoilerChange={getItemSpoilerChange(
                                        current,
                                        proposed,
                                    )}
                                    currentSpoiler={isItemSpoiler(current)}
                                    proposedSpoiler={isItemSpoiler(proposed)}
                                    current={
                                        <RelationValue
                                            relation={current}
                                            characterName={characterName}
                                        />
                                    }
                                    proposed={
                                        <RelationValue
                                            relation={proposed}
                                            characterName={characterName}
                                        />
                                    }
                                />
                            );
                        })}
                    </Section>
                )}
                {links.length > 0 && (
                    <Section title={CHARACTER_EDIT_GROUPS.external}>
                        {links.map((row) => (
                            <DiffRow
                                key={(row.proposed ?? row.current)?.url}
                                status={row.status}
                                current={<LinkValue link={row.current} />}
                                proposed={<LinkValue link={row.proposed} />}
                            />
                        ))}
                    </Section>
                )}
            </div>
        </DeletedImagesContext.Provider>
    );
};

export default EditDiff;
