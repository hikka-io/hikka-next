import type { FC } from 'react';

import {
    getDeclensionWord,
    getNotificationGroupActors,
    getNotificationGroupDescription,
} from '@hikka/core';

import MaterialSymbolsKeyboardArrowDownRounded from '@/components/icons/material-symbols/MaterialSymbolsKeyboardArrowDownRounded';
import { MDViewer } from '@/components/markdown';
import RelativeTime from '@/components/relative-time';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { cn } from '@/utils/cn';

import { ACCENT_BADGE_CLASSES } from '../notification-accents';
import type {
    Notification,
    NotificationGroup as NotificationGroupData,
} from '../types';
import { useMarkGroupSeen } from '../use-mark-group-seen';
import NotificationItem from './notification-item';
import NotificationLeadingVisual from './notification-leading-visual';

type Props = {
    // A server group; `items` are its newest members. A group of one renders as a plain row.
    group: NotificationGroupData;
    onNavigate?: () => void;
};

const UNSEEN_FORMS = ['нове', 'нові', 'нових'] as const;
const NOTIFICATION_FORMS = ['сповіщення', 'сповіщення', 'сповіщень'] as const;

const StackAvatar: FC<{ src?: string; alt?: string; className: string }> = ({
    src,
    alt,
    className,
}) => (
    <Avatar className={cn('absolute size-7 rounded-md', className)}>
        <AvatarImage className="rounded-md object-cover" src={src} alt={alt} />
        <AvatarFallback className="rounded-md bg-secondary font-medium text-xs uppercase">
            {alt?.[0]}
        </AvatarFallback>
    </Avatar>
);

// Two newest actors overlap diagonally in the same 40px slot, so rows stay aligned with single items.
const GroupLeadingVisual: FC<{ items: Notification[] }> = ({ items }) => {
    const [latest] = items;
    const [front, back] = getNotificationGroupActors(items);
    if (!back)
        return (
            <NotificationLeadingVisual
                actor={latest.actor}
                contentImage={latest.contentImage}
                typeIcon={latest.typeIcon}
                accent={latest.accent}
            />
        );

    return (
        <div className="relative size-10 shrink-0">
            <StackAvatar
                src={back.avatar}
                alt={back.username}
                className="top-0 left-0"
            />
            <StackAvatar
                src={front.avatar}
                alt={front.username}
                className="right-0 bottom-0 ring-2 ring-popover"
            />
            <div
                className={cn(
                    'absolute -right-0.5 -bottom-0.5 flex size-4 items-center justify-center rounded-sm border [&_svg]:size-2.5',
                    ACCENT_BADGE_CLASSES[latest.accent],
                )}
            >
                {latest.typeIcon}
            </div>
        </div>
    );
};

const NotificationGroup: FC<Props> = ({ group, onNavigate }) => {
    const markGroupSeen = useMarkGroupSeen(group);

    const { items, count, unseen } = group;
    const [latest] = items;

    if (count === 1)
        return (
            <NotificationItem
                data={latest}
                onNavigate={onNavigate}
                onSeen={markGroupSeen}
            />
        );

    const hidden = count - items.length;
    // The server never groups upvotes with downvotes, so this is the signed count.
    const score = latest.scoreSign ? latest.scoreSign * count : 0;

    return (
        <Collapsible
            onOpenChange={(open) => open && markGroupSeen()}
            className="border-border border-t first:border-t-0"
        >
            <CollapsibleTrigger
                nativeButton={false}
                render={<div />}
                className={cn(
                    'group/item flex w-full cursor-pointer gap-3 border-l-4 px-3 py-2.5 text-left outline-none transition-colors focus-visible:bg-muted',
                    unseen > 0
                        ? 'border-l-primary-foreground/60 bg-primary-foreground/10'
                        : 'border-l-transparent',
                    'hover:bg-muted',
                )}
            >
                <GroupLeadingVisual items={items} />

                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium text-sm leading-tight">
                            {latest.title}
                        </span>
                        <div className="flex shrink-0 items-center gap-1">
                            <span
                                className={cn(
                                    'rounded-sm border px-1 font-bold text-xs tabular-nums',
                                    score > 0
                                        ? ACCENT_BADGE_CLASSES.success
                                        : score < 0
                                          ? ACCENT_BADGE_CLASSES.destructive
                                          : ACCENT_BADGE_CLASSES.neutral,
                                )}
                            >
                                {score > 0
                                    ? `+${score}`
                                    : score < 0
                                      ? score
                                      : count}
                            </span>
                            <MaterialSymbolsKeyboardArrowDownRounded className="size-5 text-muted-foreground transition-transform group-hover/item:text-foreground group-data-panel-open/item:rotate-180" />
                        </div>
                    </div>
                    <MDViewer
                        preview
                        className="prose-inline line-clamp-2 text-muted-foreground text-xs! group-hover/item:text-foreground"
                    >
                        {getNotificationGroupDescription(group)}
                    </MDViewer>
                    <div className="flex items-center gap-1.5 text-xs">
                        <RelativeTime
                            value={latest.created}
                            className="opacity-60 group-hover/item:opacity-100"
                        />
                        {unseen > 0 && unseen < count && (
                            <span className="font-medium text-primary-foreground">
                                · {unseen}{' '}
                                {getDeclensionWord(unseen, UNSEEN_FORMS)}
                            </span>
                        )}
                    </div>
                </div>
            </CollapsibleTrigger>

            <CollapsibleContent
                keepMounted
                className="overflow-hidden border-border border-t data-closed:animate-collapsible-up data-open:animate-collapsible-down"
            >
                {items.map((item) => (
                    <NotificationItem
                        key={item.reference}
                        data={item}
                        onNavigate={onNavigate}
                        onSeen={markGroupSeen}
                        className="pl-8"
                    />
                ))}
                {hidden > 0 && (
                    <p className="border-border border-t px-3 py-2.5 pl-8 text-muted-foreground text-xs">
                        Ще {hidden}{' '}
                        {getDeclensionWord(hidden, NOTIFICATION_FORMS)}
                    </p>
                )}
            </CollapsibleContent>
        </Collapsible>
    );
};

export default NotificationGroup;
