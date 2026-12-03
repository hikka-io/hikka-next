import type { FC } from 'react';

import { ContentTypeEnum } from '@hikka/api';

import NovelCard from '@/components/content-card/novel-card';
import MaterialSymbolsMenuBookRounded from '@/components/icons/material-symbols/MaterialSymbolsMenuBookRounded';
import { useInfiniteList } from '@/utils/api/use-infinite-list';
import { useParams } from '@/utils/navigation';

import AppearanceGrid from '../appearance-grid';
import { entityAppearanceOptions } from '../queries';

import { MOBILE_CARD_WIDTH } from './card-width';

type Props = {
    extended?: boolean;
};

const CharacterNovel: FC<Props> = ({ extended }) => {
    const params = useParams();
    const { list, fetchNextPage, hasNextPage, isFetchingNextPage, ref } =
        useInfiniteList(
            entityAppearanceOptions(
                ContentTypeEnum.CHARACTER,
                'novel',
                String(params.slug),
                { preview: !extended },
            ),
        );

    return (
        <AppearanceGrid
            title="Ранобе"
            emptyTitle="Ранобе не знайдено"
            emptyIcon={<MaterialSymbolsMenuBookRounded />}
            href={`/characters/${params.slug}/novel`}
            extended={extended}
            list={list}
            fetchNextPage={fetchNextPage}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            ref={ref}
            stackClassName={MOBILE_CARD_WIDTH}
            renderItem={(ch) => (
                <NovelCard key={ch.novel.slug} item={ch.novel} />
            )}
        />
    );
};

export default CharacterNovel;
