import { type FC, useEffect, useMemo, useState } from 'react';

import { range } from '@antfu/utils';

import type { MainContentTypeEnum } from '@hikka/api';
import {
    type FollowingSort,
    type FollowingUser,
    sortFollowings,
} from '@hikka/core';

import Block from '@/components/ui/block';
import { Header, HeaderTitle } from '@/components/ui/header';
import {
    ResponsiveModal,
    ResponsiveModalContent,
} from '@/components/ui/responsive-modal';
import { useCloseOnRouteChange } from '@/services/hooks/use-close-on-route-change';
import { useVisibleOnce } from '@/services/hooks/use-visible-once';
import { useSession } from '@/services/session';
import { useInfiniteList } from '@/utils/api/use-infinite-list';
import { useParams } from '@/utils/navigation';

import {
    contentFollowingOptions,
    FOLLOWING_PREVIEW_SIZE,
    FOLLOWING_SORT_SIZE,
} from '../queries';
import FollowingItem from './components/following-item';
import FollowingItemSkeleton from './components/following-item-skeleton';
import {
    FollowingSortTabs,
    useFollowingStatusDates,
} from './following-sort-tabs';
import FollowingsModal from './followings-modal';

type SortedPreviewProps = {
    contentType: MainContentTypeEnum;
    slug: string;
    list: readonly FollowingUser[];
    sort: FollowingSort;
};

const FollowingsSortedPreview: FC<SortedPreviewProps> = ({
    contentType,
    slug,
    list,
    sort,
}) => {
    const statusDates = useFollowingStatusDates(contentType, slug);
    const items = useMemo(
        () =>
            sortFollowings(list, sort, statusDates).slice(
                0,
                FOLLOWING_PREVIEW_SIZE,
            ),
        [list, sort, statusDates],
    );

    return items.map((item) => (
        <FollowingItem
            user={item}
            statusDates={statusDates}
            key={item.reference}
        />
    ));
};

type Props = {
    content_type: MainContentTypeEnum;
};

const Followings: FC<Props> = ({ content_type }) => {
    const params = useParams();
    const slug = String(params.slug);
    const { user } = useSession();
    const [open, setOpen] = useState(false);
    const [sort, setSort] = useState<FollowingSort>('score');
    const [knownTotal, setKnownTotal] = useState<number | undefined>();
    useCloseOnRouteChange(setOpen);

    const useFullList =
        sort !== 'score' && (knownTotal ?? 0) > FOLLOWING_PREVIEW_SIZE;

    const { ref, visible } = useVisibleOnce();
    const { list, pagination, isPending } = useInfiniteList(
        useFullList
            ? contentFollowingOptions(content_type, slug, {
                  size: FOLLOWING_SORT_SIZE,
              })
            : contentFollowingOptions(content_type, slug, { preview: true }),
        { enabled: !!user && visible },
    );

    useEffect(() => {
        if (pagination?.total !== undefined) {
            setKnownTotal(pagination.total);
        }
    }, [pagination?.total]);

    const totalCount = pagination?.total ?? knownTotal;

    if (!list ? !user || !isPending : list.length === 0) {
        return null;
    }

    return (
        <>
            <div ref={ref}>
                <Block variant="card" id="content-followings">
                    <Header>
                        <HeaderTitle
                            onClick={() => setOpen(true)}
                            count={totalCount}
                            countPending={totalCount === undefined && !list}
                        >
                            Відстежується
                        </HeaderTitle>
                    </Header>
                    <FollowingSortTabs value={sort} onValueChange={setSort} />
                    <div className="flex flex-col gap-6">
                        {!list &&
                            range(0, FOLLOWING_PREVIEW_SIZE).map((index) => (
                                <FollowingItemSkeleton key={index} />
                            ))}
                        {list && list.length > 0 && (
                            <FollowingsSortedPreview
                                contentType={content_type}
                                slug={slug}
                                list={list}
                                sort={sort}
                            />
                        )}
                    </div>
                </Block>
            </div>
            <ResponsiveModal open={open} onOpenChange={setOpen} type="sheet">
                <ResponsiveModalContent side="left" title="Відстежується">
                    <FollowingsModal
                        content_type={content_type}
                        initialSort={sort}
                    />
                </ResponsiveModalContent>
            </ResponsiveModal>
        </>
    );
};

export default Followings;
