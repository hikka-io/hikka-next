import type { FC } from 'react';

import { characterNovelInfiniteOptions } from '@hikka/api';

import NovelCard from '@/components/content-card/novel-card';
import AppearanceGrid from '@/features/entities/appearance-grid';
import { useInfiniteList } from '@/utils/api/use-infinite-list';
import { useParams } from '@/utils/navigation';

import { MOBILE_CARD_WIDTH } from './card-width';

type Props = {
    extended?: boolean;
};

const Novel: FC<Props> = ({ extended }) => {
    const params = useParams();
    const { list, fetchNextPage, hasNextPage, isFetchingNextPage, ref } =
        useInfiniteList(
            characterNovelInfiniteOptions({
                path: { slug: String(params.slug) },
            }),
        );

    return (
        <AppearanceGrid
            title="Ранобе"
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

export default Novel;
