import { type FC, memo, type PropsWithChildren, type ReactNode } from 'react';

import { useQuery } from '@tanstack/react-query';

import {
    ContentTypeEnum,
    followStatsOptions,
    ReadContentTypeEnum,
    userProfileOptions,
    userReadStatsOptions,
    userReferenceOptions,
    userWatchStatsOptions,
} from '@hikka/api';
import { hasPublicRecap, isUserReference, recapPath } from '@hikka/core';

import { FollowButton } from '@/components/action-buttons';
import { RoleBadge } from '@/components/badges';
import ContentTypeIcon from '@/components/content-type-icon';
import { MDViewer } from '@/components/markdown';
import RecapFrame from '@/components/recap-frame';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/utils/cn';
import { Link } from '@/utils/navigation';

import HoverCardWrapper from './hover-card-wrapper';
import { UserTooltipSkeleton } from './tooltip-skeleton';

type TooltipDataProps = {
    username: string;
};

type Props = PropsWithChildren & {
    username?: string;
};

const TooltipData: FC<TooltipDataProps> = ({ username: usernameOrRef }) => {
    const isReference = isUserReference(usernameOrRef);

    const { data: referencedUser } = useQuery({
        ...userReferenceOptions({ path: { reference: usernameOrRef } }),
        enabled: isReference,
    });

    const username = isReference
        ? (referencedUser?.username ?? '')
        : usernameOrRef;
    const enabled = username.length > 0;

    const { data: user } = useQuery({
        ...userProfileOptions({ path: { username } }),
        enabled,
    });
    const { data: followStats } = useQuery({
        ...followStatsOptions({ path: { username } }),
        enabled,
    });
    const { data: watchStats } = useQuery({
        ...userWatchStatsOptions({ path: { username } }),
        enabled,
    });
    const { data: mangaStats } = useQuery({
        ...userReadStatsOptions({
            path: {
                username,
                content_type: ReadContentTypeEnum.MANGA,
            },
        }),
        enabled,
    });
    const { data: novelStats } = useQuery({
        ...userReadStatsOptions({
            path: {
                username,
                content_type: ReadContentTypeEnum.NOVEL,
            },
        }),
        enabled,
    });

    if (!user && !followStats) {
        return <UserTooltipSkeleton />;
    }

    const avatar = (
        <Avatar className="rounded-md">
            <AvatarImage className="rounded-md" src={user?.avatar} />
            <AvatarFallback className="rounded-md">
                {username[0]}
            </AvatarFallback>
        </Avatar>
    );

    return (
        <div className="flex w-64 flex-col gap-4">
            <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                    <div
                        className={cn(
                            'flex',
                            hasPublicRecap(user) ? 'gap-3.5' : 'gap-2',
                        )}
                    >
                        <div className="relative">
                            {hasPublicRecap(user) ? (
                                <RecapFrame>
                                    <Link
                                        to={recapPath(username)}
                                        aria-label="Відкрити підсумки 2026"
                                    >
                                        {avatar}
                                    </Link>
                                </RecapFrame>
                            ) : (
                                avatar
                            )}
                            {user?.active && (
                                <div className="absolute -right-1 -bottom-1 z-1 size-3 rounded-full border border-border bg-success-foreground" />
                            )}
                        </div>
                        <div className="flex flex-row items-center gap-2">
                            <h4 className="font-semibold text-sm">
                                {username}
                            </h4>
                            <RoleBadge role={user?.role} />
                        </div>
                    </div>
                    <FollowButton user={user} className="size-9 p-0" iconOnly />
                </div>
                {user?.description && (
                    <MDViewer
                        preview
                        className="prose-inline line-clamp-1 text-muted-foreground text-xs"
                    >
                        {user.description}
                    </MDViewer>
                )}
            </div>
            <div className="flex gap-4 text-xs">
                <span className="font-bold">
                    {followStats ? followStats.followers : 0}
                    <span className="font-medium text-muted-foreground text-xs leading-tight">
                        {' '}
                        стежать
                    </span>
                </span>
                <span className="font-bold">
                    {followStats ? followStats.following : 0}
                    <span className="font-medium text-muted-foreground text-xs leading-tight">
                        {' '}
                        відстежується
                    </span>
                </span>
            </div>
            <Separator className="-mx-4 w-auto" />
            <div className="flex justify-between font-semibold text-sm">
                <div className="flex flex-1 items-center gap-2">
                    <ContentTypeIcon
                        contentType={ContentTypeEnum.ANIME}
                        className="text-muted-foreground"
                    />
                    {watchStats?.completed}
                </div>
                <div className="flex flex-1 items-center gap-2">
                    <ContentTypeIcon
                        contentType={ContentTypeEnum.MANGA}
                        className="text-muted-foreground"
                    />
                    {mangaStats?.completed}
                </div>
                <div className="flex flex-1 items-center gap-2">
                    <ContentTypeIcon
                        contentType={ContentTypeEnum.NOVEL}
                        className="text-muted-foreground"
                    />
                    {novelStats?.completed}
                </div>
            </div>
        </div>
    );
};

const UserTooltip: FC<Props> = ({ username, children }) => {
    if (!username) return children as ReactNode;

    return (
        <HoverCardWrapper
            size="auto"
            content={<TooltipData username={username} />}
        >
            {children}
        </HoverCardWrapper>
    );
};

export default memo(UserTooltip);
