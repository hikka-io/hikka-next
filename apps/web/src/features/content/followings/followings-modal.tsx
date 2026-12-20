import { type FC, useEffect, useMemo, useState } from 'react';

import type {
    MainContentTypeEnum,
    UserResponseWithRead,
    UserResponseWithWatch,
} from '@hikka/api';
import {
    type FollowingSort,
    type FollowingUser,
    sortFollowings,
} from '@hikka/core';

import MaterialSymbolsPerson2OutlineRounded from '@/components/icons/material-symbols/MaterialSymbolsPerson2OutlineRounded';
import InfiniteListSheet from '@/components/infinite-list-sheet';
import EmptyState from '@/components/ui/empty-state';
import { useInfiniteList } from '@/utils/api/use-infinite-list';
import { useParams } from '@/utils/navigation';

import { contentFollowingOptions, FOLLOWING_SORT_SIZE } from '../queries';
import FollowingItem from './components/following-item';
import FollowingItemSkeleton from './components/following-item-skeleton';
import {
    FollowingSortTabs,
    useFollowingStatusDates,
} from './following-sort-tabs';

const EMPTY_STATE = (
    <EmptyState
        icon={<MaterialSymbolsPerson2OutlineRounded />}
        title="Тут поки порожньо"
        description="Ніхто з користувачів, за якими ви стежите, ще не додав цей тайтл до списку"
    />
);

type SortedSheetProps = {
    contentType: MainContentTypeEnum;
    slug: string;
    list: FollowingUser[];
    sort: FollowingSort;
    isLoading: boolean;
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
    fetchNextPage: () => void;
    loadMoreRef: (node?: Element | null) => void;
};

const FollowingsModalSortedList: FC<SortedSheetProps> = ({
    contentType,
    slug,
    list,
    sort,
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    loadMoreRef,
}) => {
    const statusDates = useFollowingStatusDates(contentType, slug);
    const sorted = useMemo(
        () => sortFollowings(list, sort, statusDates),
        [list, sort, statusDates],
    );

    return (
        <InfiniteListSheet<UserResponseWithWatch | UserResponseWithRead>
            className="-mx-4 -mb-4 flex flex-1 flex-col gap-6 overflow-y-scroll px-4 pt-2 pb-4"
            list={sorted}
            isLoading={isLoading}
            hasNextPage={hasNextPage}
            isFetchingNextPage={isFetchingNextPage}
            fetchNextPage={fetchNextPage}
            loadMoreRef={loadMoreRef}
            skeleton={FollowingItemSkeleton}
            renderItem={(item) => (
                <FollowingItem
                    user={item}
                    statusDates={statusDates}
                    key={item.reference}
                />
            )}
            emptyState={EMPTY_STATE}
        />
    );
};

type Props = {
    content_type: MainContentTypeEnum;
    initialSort?: FollowingSort;
};

const FollowingsModal: FC<Props> = ({
    content_type,
    initialSort = 'score',
}) => {
    const params = useParams();
    const slug = String(params.slug);
    const [sort, setSort] = useState<FollowingSort>(initialSort);
    const [hasMultiplePages, setHasMultiplePages] = useState(false);

    useEffect(() => {
        setSort(initialSort);
    }, [initialSort]);

    const useExpandedSize =
        sort !== 'score' && (initialSort !== 'score' || hasMultiplePages);

    const {
        list,
        pagination,
        hasNextPage,
        isFetchingNextPage,
        isLoading,
        fetchNextPage,
        ref,
    } = useInfiniteList(
        useExpandedSize
            ? contentFollowingOptions(content_type, slug, {
                  size: FOLLOWING_SORT_SIZE,
              })
            : contentFollowingOptions(content_type, slug),
    );

    useEffect(() => {
        if (pagination && pagination.pages > 1) {
            setHasMultiplePages(true);
        }
    }, [pagination]);

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-4">
            <FollowingSortTabs value={sort} onValueChange={setSort} />
            {list && list.length > 0 ? (
                <FollowingsModalSortedList
                    contentType={content_type}
                    slug={slug}
                    list={list}
                    sort={sort}
                    isLoading={isLoading}
                    hasNextPage={hasNextPage}
                    isFetchingNextPage={isFetchingNextPage}
                    fetchNextPage={fetchNextPage}
                    loadMoreRef={ref}
                />
            ) : (
                <InfiniteListSheet<UserResponseWithWatch | UserResponseWithRead>
                    className="-mx-4 -mb-4 flex flex-1 flex-col gap-6 overflow-y-scroll px-4 pt-2 pb-4"
                    list={list}
                    isLoading={isLoading}
                    hasNextPage={hasNextPage}
                    isFetchingNextPage={isFetchingNextPage}
                    fetchNextPage={fetchNextPage}
                    loadMoreRef={ref}
                    skeleton={FollowingItemSkeleton}
                    renderItem={(item) => (
                        <FollowingItem user={item} key={item.reference} />
                    )}
                    emptyState={EMPTY_STATE}
                />
            )}
        </div>
    );
};

export default FollowingsModal;
