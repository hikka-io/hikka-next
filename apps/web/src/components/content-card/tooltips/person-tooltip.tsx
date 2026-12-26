import { type FC, memo, type PropsWithChildren, type ReactNode } from 'react';

import { useQuery } from '@tanstack/react-query';

import {
    type PersonAnimeResponse,
    type PersonCharactersResponse,
    personAnimeOptions,
    personInfoOptions,
    personVoicesOptions,
} from '@hikka/api';

import MaterialSymbolsMoreHoriz from '@/components/icons/material-symbols/MaterialSymbolsMoreHoriz';
import { MDViewer } from '@/components/markdown';
import { useTitle } from '@/services/session';

import { contentEntity } from '../entity';
import EntityCard from '../entity-card';
import PersonPlaceholder from '../person-placeholder';
import PosterCard from '../poster-card';
import HoverCardWrapper from './hover-card-wrapper';
import { PersonTooltipSkeleton } from './tooltip-skeleton';

type TooltipDataProps = {
    slug: string;
};

type Props = PropsWithChildren & {
    slug?: string;
};

const PersonAnimeList: FC<{ list?: PersonAnimeResponse[]; slug: string }> = ({
    list,
    slug,
}) => {
    if (!list || list.length === 0) return null;

    return (
        <div className="flex flex-col gap-2">
            <span className="font-medium text-muted-foreground text-sm leading-tight">
                Роботи
            </span>
            <div className="flex gap-2">
                {list.slice(0, 5).map(({ anime }) => (
                    <EntityCard
                        containerClassName="rounded-(--base-radius)"
                        className="w-10"
                        key={anime.slug}
                        entity={contentEntity(anime)}
                        title={null}
                        containerRatio={0.7}
                    />
                ))}
                {list.length > 5 && (
                    <PosterCard
                        containerClassName="rounded-(--base-radius)"
                        className="w-10"
                        href={`/people/${slug}`}
                        image={
                            <MaterialSymbolsMoreHoriz className="text-4xl text-muted-foreground" />
                        }
                        containerRatio={0.7}
                    />
                )}
            </div>
        </div>
    );
};

const PersonCharactersList: FC<{
    list?: PersonCharactersResponse[];
    slug: string;
}> = ({ list, slug }) => {
    if (!list || list.length === 0) return null;

    return (
        <div className="flex flex-col gap-2">
            <span className="font-medium text-muted-foreground text-sm leading-tight">
                Ролі
            </span>
            <div className="flex gap-2">
                {list.slice(0, 5).map(({ character }) => (
                    <EntityCard
                        containerClassName="rounded-(--base-radius)"
                        className="w-10"
                        key={character.slug}
                        entity={contentEntity(character)}
                        title={null}
                        containerRatio={0.7}
                    />
                ))}
                {list.length > 5 && (
                    <PosterCard
                        containerClassName="rounded-(--base-radius)"
                        className="w-10"
                        href={`/people/${slug}`}
                        image={
                            <MaterialSymbolsMoreHoriz className="text-4xl text-muted-foreground" />
                        }
                        containerRatio={0.7}
                    />
                )}
            </div>
        </div>
    );
};

const TooltipData: FC<TooltipDataProps> = ({ slug }) => {
    const { data } = useQuery(personInfoOptions({ path: { slug } }));
    const { data: animeData } = useQuery({
        ...personAnimeOptions({ path: { slug } }),
        enabled: Boolean(
            data && data.characters_count === 0 && data.anime_count > 0,
        ),
    });
    const { data: charactersData } = useQuery({
        ...personVoicesOptions({ path: { slug } }),
        enabled: Boolean(data && data.characters_count > 0),
    });

    const anime = animeData?.list;
    const characters = charactersData?.list;

    const name = useTitle(data);

    if (!data || (!anime && !characters)) {
        return <PersonTooltipSkeleton />;
    }

    return (
        <div className="flex w-96 gap-4 text-left">
            <PosterCard
                className="w-20"
                image={data.image || <PersonPlaceholder person={data} />}
                containerRatio={0.7}
                href={`/people/${data.slug}`}
            />
            <div className="flex w-full flex-1 flex-col gap-2">
                <div className="flex items-center gap-2">
                    <span className="line-clamp-2 font-bold text-sm leading-tight">
                        {name}
                    </span>
                </div>
                <div className="flex flex-col gap-2">
                    <MDViewer className="md:prose-inline whitespace-normal break-normal text-muted-foreground text-sm md:line-clamp-3">
                        {data.description_ua}
                    </MDViewer>
                    {data.characters_count === 0 && (
                        <PersonAnimeList list={anime} slug={data.slug} />
                    )}
                    <PersonCharactersList list={characters} slug={data.slug} />
                </div>
            </div>
        </div>
    );
};

const PersonTooltip: FC<Props> = ({ slug, children }) => {
    if (!slug) return children as ReactNode;

    return (
        <HoverCardWrapper size="auto" content={<TooltipData slug={slug} />}>
            {children}
        </HoverCardWrapper>
    );
};

export default memo(PersonTooltip);
