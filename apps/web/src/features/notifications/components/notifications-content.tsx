import { type FC, Fragment, type Ref } from 'react';

import { type GroupedNotifications, NOTIFICATION_SECTIONS } from '@hikka/core';

import LoadMoreButton from '@/components/load-more-button';
import { SkeletonText } from '@/components/ui/skeleton';

import type { NotificationGroup as NotificationGroupData } from '../types';
import NotFoundNotifications from './not-found-notifications';
import NotificationGroup from './notification-group';
import NotificationItemSkeleton from './notification-item-skeleton';

type Props = {
    groups: NotificationGroupData[] | undefined;
    grouped: GroupedNotifications<NotificationGroupData>;
    hasNextPage: boolean | undefined;
    isFetchingNextPage: boolean;
    fetchNextPage: () => void;
    loadMoreRef: Ref<HTMLButtonElement>;
    onNavigate?: () => void;
};

const SECTION_LABEL_CLASSNAME =
    'border-border border-b surface-inset px-3 py-1.5 font-medium text-muted-foreground text-xs';

const NotificationsContent: FC<Props> = ({
    groups,
    grouped,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    loadMoreRef,
    onNavigate,
}) => {
    return (
        <div className="no-scrollbar -m-4 flex h-full flex-1 flex-col overflow-y-auto md:m-0">
            {groups === undefined ? (
                <>
                    <div className={SECTION_LABEL_CLASSNAME}>
                        <SkeletonText barClassName="w-16" />
                    </div>
                    <NotificationItemSkeleton />
                    <NotificationItemSkeleton />
                    <NotificationItemSkeleton />
                </>
            ) : groups.length === 0 ? (
                <NotFoundNotifications />
            ) : (
                NOTIFICATION_SECTIONS.map(({ key, label }) => {
                    const sectionGroups = grouped[key];
                    if (sectionGroups.length === 0) return null;
                    return (
                        <Fragment key={key}>
                            <div className={SECTION_LABEL_CLASSNAME}>
                                {label}
                            </div>
                            {sectionGroups.map((group) => (
                                <NotificationGroup
                                    key={group.reference}
                                    group={group}
                                    onNavigate={onNavigate}
                                />
                            ))}
                        </Fragment>
                    );
                })
            )}
            {hasNextPage && (
                <div className="px-2 py-3">
                    <LoadMoreButton
                        isFetchingNextPage={isFetchingNextPage}
                        fetchNextPage={fetchNextPage}
                        ref={loadMoreRef}
                    />
                </div>
            )}
        </div>
    );
};

export default NotificationsContent;
