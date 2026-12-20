import { type ComponentType, type FC, useEffect, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import type {
    MainContentTypeEnum,
    ReadResponse,
    WatchResponse,
} from '@hikka/api';
import {
    extractTitleStatusHistory,
    shouldScanMoreUserHistory,
    type TitleStatusEvent,
} from '@hikka/core';

import { LIST_STATUS_ICONS } from '@/components/icons/list-status-icons';
import MaterialSymbolsDeleteForeverRounded from '@/components/icons/material-symbols/MaterialSymbolsDeleteForeverRounded';
import MaterialSymbolsHistoryRounded from '@/components/icons/material-symbols/MaterialSymbolsHistoryRounded';
import RelativeTime from '@/components/relative-time';
import { StatusIconChip } from '@/components/tracking';
import Block from '@/components/ui/block';
import { Header, HeaderActions, HeaderTitle } from '@/components/ui/header';
import Spinner from '@/components/ui/spinner';
import { useVisibleOnce } from '@/services/hooks/use-visible-once';
import { useSession } from '@/services/session';
import { listEntryOptions } from '@/utils/api/content-queries';
import { useInfiniteList } from '@/utils/api/use-infinite-list';
import { useParams } from '@/utils/navigation';

import {
    USER_TITLE_HISTORY_MAX_PAGES,
    userTitleHistoryOptions,
} from './queries';

type StatusIconComponent = ComponentType<{ className?: string }>;

const EventNode: FC<{ event: TitleStatusEvent }> = ({ event }) => {
    if (event.kind === 'status' && event.status) {
        const icon = (
            LIST_STATUS_ICONS[event.medium] as Record<
                string,
                StatusIconComponent
            >
        )[event.status];

        if (icon) {
            return <StatusIconChip status={event.status} icon={icon} />;
        }
    }

    if (event.kind === 'delete') {
        return (
            <div className="w-fit rounded-sm border border-destructive-border bg-destructive p-1 text-destructive-foreground">
                <MaterialSymbolsDeleteForeverRounded className="size-3!" />
            </div>
        );
    }

    return (
        <div className="w-fit rounded-sm border border-border bg-secondary p-1 text-muted-foreground">
            <MaterialSymbolsHistoryRounded className="size-3!" />
        </div>
    );
};

type CardProps = {
    contentType: MainContentTypeEnum;
    slug: string;
    username: string;
    listItem: WatchResponse | ReadResponse;
};

const UserActivityCard: FC<CardProps> = ({
    contentType,
    slug,
    username,
    listItem,
}) => {
    const { ref, visible } = useVisibleOnce();
    const {
        data,
        list,
        hasNextPage,
        isFetchingNextPage,
        isPending,
        isError,
        fetchNextPage,
    } = useInfiniteList(userTitleHistoryOptions(username), {
        enabled: visible,
    });

    useEffect(() => {
        if (
            !visible ||
            !hasNextPage ||
            isFetchingNextPage ||
            isError ||
            !shouldScanMoreUserHistory(
                data?.pages,
                listItem.created,
                USER_TITLE_HISTORY_MAX_PAGES,
            )
        ) {
            return;
        }

        void fetchNextPage();
    }, [
        visible,
        hasNextPage,
        isFetchingNextPage,
        isError,
        data?.pages,
        listItem.created,
        fetchNextPage,
    ]);

    const events = useMemo(
        () => extractTitleStatusHistory(list, contentType, slug, listItem),
        [list, contentType, slug, listItem],
    );

    if (events.length === 0) return null;

    const isScanning = visible && (isPending || isFetchingNextPage);

    return (
        <div ref={ref}>
            <Block variant="card" id="content-user-activity">
                <Header>
                    <HeaderTitle>Власна активність</HeaderTitle>
                    {isScanning && (
                        <HeaderActions>
                            <Spinner
                                className="size-3.5 text-muted-foreground"
                                aria-label="Завантаження історії"
                            />
                        </HeaderActions>
                    )}
                </Header>
                <ol className="flex flex-col">
                    {events.map((event) => (
                        <li
                            key={event.id}
                            className="relative flex items-start gap-3 not-last:pb-4 not-last:before:absolute not-last:before:top-6 not-last:before:bottom-0 not-last:before:left-[10px] not-last:before:w-0.5 not-last:before:bg-border not-last:before:content-['']"
                        >
                            <div className="relative z-10 mt-0.5 shrink-0">
                                <EventNode event={event} />
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                <span className="font-medium text-sm leading-snug">
                                    {event.label}
                                </span>
                                <RelativeTime value={event.timestamp} />
                            </div>
                        </li>
                    ))}
                </ol>
            </Block>
        </div>
    );
};

type Props = {
    content_type: MainContentTypeEnum;
};

const ContentUserActivity: FC<Props> = ({ content_type }) => {
    const params = useParams();
    const slug = String(params.slug);
    const { user } = useSession();

    const { data: listItem } = useQuery({
        ...listEntryOptions(content_type, slug),
        enabled: !!user,
    });

    if (!user?.username || !listItem) {
        return null;
    }

    return (
        <UserActivityCard
            contentType={content_type}
            slug={slug}
            username={user.username}
            listItem={listItem}
        />
    );
};

export default ContentUserActivity;
