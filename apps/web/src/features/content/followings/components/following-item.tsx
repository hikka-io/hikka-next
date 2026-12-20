import type { ComponentType, FC } from 'react';

import {
    type FollowingStatusKey,
    type FollowingUser,
    followingSummary,
    type HistoryMedium,
} from '@hikka/core';

import {
    HorizontalCard,
    HorizontalCardContainer,
    HorizontalCardDescription,
    HorizontalCardImage,
    HorizontalCardTitle,
} from '@/components/horizontal-card';
import { LIST_STATUS_ICONS } from '@/components/icons/list-status-icons';
import MaterialSymbolsStarRounded from '@/components/icons/material-symbols/MaterialSymbolsStarRounded';
import RelativeTime from '@/components/relative-time';
import { StatusIconChip } from '@/components/tracking';
import { Badge } from '@/components/ui/badge';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

type StatusIconComponent = ComponentType<{ className?: string }>;

const getStatusIcon = (
    medium: HistoryMedium,
    statusKey: FollowingStatusKey,
): StatusIconComponent | undefined =>
    (LIST_STATUS_ICONS[medium] as Record<string, StatusIconComponent>)[
        statusKey
    ];

type Props = {
    user: FollowingUser;
    statusDates?: ReadonlyMap<string, number>;
    className?: string;
};

const FollowingItem: FC<Props> = ({ user, statusDates, className }) => {
    const summary = followingSummary(user, statusDates);

    if (!summary) return null;

    const statusIcon = getStatusIcon(summary.medium, summary.statusKey);

    return (
        <HorizontalCard className={className}>
            <HorizontalCardImage
                className="w-10"
                image={user.avatar}
                imageRatio={1}
                href={`/u/${user.username}`}
            />
            <HorizontalCardContainer className="gap-1">
                <HorizontalCardTitle href={`/u/${user.username}`}>
                    {user.username}
                </HorizontalCardTitle>
                <HorizontalCardDescription className="flex-wrap gap-y-0.5">
                    {summary.status}
                    {summary.progress && (
                        <>
                            <div className="size-1 shrink-0 rounded-full bg-muted-foreground" />
                            {summary.progress}
                        </>
                    )}
                </HorizontalCardDescription>
                {summary.statusDate > 0 && (
                    <RelativeTime value={summary.statusDate} />
                )}
            </HorizontalCardContainer>
            <div className="flex shrink-0 items-center gap-2">
                {summary.score > 0 && (
                    <Badge variant="outline" className="gap-1">
                        {summary.score}
                        <MaterialSymbolsStarRounded className="size-4 text-yellow-400" />
                    </Badge>
                )}
                {statusIcon && (
                    <Tooltip>
                        <TooltipTrigger
                            render={
                                <span
                                    role="img"
                                    className="inline-flex"
                                    aria-label={summary.status}
                                />
                            }
                        >
                            <StatusIconChip
                                status={summary.statusKey}
                                icon={statusIcon}
                            />
                        </TooltipTrigger>
                        <TooltipContent>{summary.status}</TooltipContent>
                    </Tooltip>
                )}
            </div>
        </HorizontalCard>
    );
};

export default FollowingItem;
