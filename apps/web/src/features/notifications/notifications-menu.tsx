import { type FC, type ReactNode, useMemo, useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
    type NotificationGroupResponse,
    notificationGroupsInfiniteOptions,
    notificationSeenMutation,
    paginationPageParam,
    unseenNotificationsCountOptions,
} from '@hikka/api';
import {
    convertNotificationGroup,
    groupNotificationGroupsByDay,
} from '@hikka/core';

import MaterialSymbolsNotificationsRounded from '@/components/icons/material-symbols/MaterialSymbolsNotificationsRounded';
import { Button } from '@/components/ui/button';
import {
    Drawer,
    DrawerContent,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from '@/components/ui/drawer';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useIsDesktop } from '@/services/hooks/use-media-query';
import { invalidateNotifications } from '@/utils/api/invalidate-content-state';
import { useInfiniteList } from '@/utils/api/use-infinite-list';

import NotificationsContent from './components/notifications-content';
import NotificationsHeader from './components/notifications-header';
import { convertNotification } from './convert-notification';
import NotificationCountBadge from './notification-count-badge';
import type { NotificationGroup } from './types';

type Props = {
    trigger?: (unseenCount: number) => ReactNode;
};

const NotificationsMenu: FC<Props> = ({ trigger }) => {
    const isDesktop = useIsDesktop();
    const [isOpen, setIsOpen] = useState(false);
    const [isBulkMarking, setIsBulkMarking] = useState(false);

    const queryClient = useQueryClient();

    const { data: countData } = useQuery(unseenNotificationsCountOptions());

    const {
        list,
        data,
        hasNextPage,
        isFetchingNextPage,
        fetchNextPage,
        refetch,
        ref,
    } = useInfiniteList(notificationGroupsInfiniteOptions(), {
        enabled: isOpen,
    });

    // A reopen refetch realigns drifted pages; loading more must not cancel it.
    const loadMore = () => void fetchNextPage({ cancelRefetch: false });

    const { mutateAsync: markSeen } = useMutation(notificationSeenMutation());

    // Offset pages drift as groups gain members, so a group can slip between two loaded
    // pages. Opening refetches them all (a refetch runs while the list is still disabled),
    // cancelling a pending next page so it cannot land on the stale ones. A single page is
    // left to the usual staleness.
    const handleOpenChange = (open: boolean) => {
        if (open && (data?.pages.length ?? 0) > 1)
            void refetch({ cancelRefetch: true });
        setIsOpen(open);
    };

    const warmList = () => {
        if (isOpen) return;
        void queryClient.prefetchInfiniteQuery({
            ...notificationGroupsInfiniteOptions(),
            ...paginationPageParam(),
        });
    };

    const { groups, grouped } = useMemo(() => {
        // Offset pages shift when a group gains a member between loads, so a group can repeat.
        const references = new Set<string>();
        const converted = (list as NotificationGroupResponse[] | undefined)
            ?.filter(
                (g) =>
                    !references.has(g.reference) && references.add(g.reference),
            )
            .map((g) => convertNotificationGroup(g, convertNotification))
            .filter((g): g is NotificationGroup => g !== null);
        return {
            groups: converted,
            grouped: groupNotificationGroupsByDay(converted ?? []),
        };
    }, [list]);

    const unseenCount = countData?.unseen ?? 0;

    // The per-notification endpoint also flips everything older, so marking the newest
    // covers members beyond the ones each group returns.
    const handleMarkAllSeen = async () => {
        const newest = groups?.[0]?.items[0];
        if (!newest) return;
        setIsBulkMarking(true);
        try {
            await markSeen({
                path: { notification_reference: newest.reference },
            }).catch(() => undefined);
            await invalidateNotifications(queryClient);
        } finally {
            setIsBulkMarking(false);
        }
    };

    const triggerButton = trigger ? (
        trigger(unseenCount)
    ) : (
        <Button
            variant="outline"
            size="icon-md"
            className="lifted-edges relative rounded-md"
        >
            <MaterialSymbolsNotificationsRounded />
            {unseenCount > 0 && (
                <NotificationCountBadge
                    count={unseenCount}
                    className="-right-1 -bottom-1 absolute"
                />
            )}
        </Button>
    );

    if (isDesktop) {
        return (
            <DropdownMenu open={isOpen} onOpenChange={handleOpenChange}>
                <DropdownMenuTrigger
                    render={triggerButton as React.ReactElement}
                    onPointerEnter={warmList}
                    onFocus={warmList}
                />
                <DropdownMenuContent
                    align="end"
                    className="flex max-h-128 w-80 flex-col p-0 sm:w-96"
                >
                    <NotificationsHeader
                        unseenCount={unseenCount}
                        isBulkMarking={isBulkMarking}
                        onMarkAllSeen={handleMarkAllSeen}
                        className="surface-inset px-3 py-3.5"
                    />
                    <DropdownMenuSeparator className="m-0" />
                    <NotificationsContent
                        groups={groups}
                        grouped={grouped}
                        hasNextPage={hasNextPage}
                        isFetchingNextPage={isFetchingNextPage}
                        fetchNextPage={loadMore}
                        loadMoreRef={ref}
                        onNavigate={() => setIsOpen(false)}
                    />
                </DropdownMenuContent>
            </DropdownMenu>
        );
    }

    return (
        <Drawer open={isOpen} onOpenChange={handleOpenChange}>
            <DrawerTrigger
                render={triggerButton as React.ReactElement}
                onPointerEnter={warmList}
                onFocus={warmList}
            />
            <DrawerContent className="max-h-[85dvh]">
                <DrawerHeader className="border-border border-b p-0">
                    <DrawerTitle className="sr-only">Сповіщення</DrawerTitle>

                    <NotificationsHeader
                        unseenCount={unseenCount}
                        isBulkMarking={isBulkMarking}
                        onMarkAllSeen={handleMarkAllSeen}
                        className="px-4 py-4"
                    />
                </DrawerHeader>
                <NotificationsContent
                    groups={groups}
                    grouped={grouped}
                    hasNextPage={hasNextPage}
                    isFetchingNextPage={isFetchingNextPage}
                    fetchNextPage={loadMore}
                    loadMoreRef={ref}
                    onNavigate={() => setIsOpen(false)}
                />
            </DrawerContent>
        </Drawer>
    );
};

export default NotificationsMenu;
