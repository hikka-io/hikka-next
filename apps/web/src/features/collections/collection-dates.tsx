import type { FC } from 'react';

import { CalendarPlus, RefreshCw } from 'lucide-react';

import { formatTimestamp } from '@hikka/core';

import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/utils/cn';

type Props = {
    /** Unix timestamp in seconds when the collection was created. */
    created: number;
    /** Unix timestamp in seconds when the collection was last updated. */
    updated: number;
    className?: string;
    /** Reference timestamp in ms; defaults to Date.now(). */
    now?: number;
};

const CollectionDates: FC<Props> = ({ created, updated, className, now }) => {
    const nowMs = now ?? Date.now();
    const createdDate = formatTimestamp(created, nowMs);
    const updatedDate =
        updated > created ? formatTimestamp(updated, nowMs) : null;
    const showUpdated =
        updatedDate !== null && updatedDate.label !== createdDate.label;

    return (
        <div
            className={cn(
                'inline-flex flex-wrap items-center gap-x-3 gap-y-0.5 text-muted-foreground text-xs',
                className,
            )}
        >
            <Tooltip>
                <TooltipTrigger
                    render={
                        <time
                            dateTime={createdDate.iso}
                            suppressHydrationWarning
                            className="inline-flex shrink-0 items-center gap-1"
                        />
                    }
                >
                    <CalendarPlus
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                    />
                    <span className="sr-only">Створено: </span>
                    {createdDate.label}
                </TooltipTrigger>
                <TooltipContent>Створено · {createdDate.full}</TooltipContent>
            </Tooltip>
            {showUpdated && (
                <Tooltip>
                    <TooltipTrigger
                        render={
                            <time
                                dateTime={updatedDate.iso}
                                suppressHydrationWarning
                                className="inline-flex shrink-0 items-center gap-1"
                            />
                        }
                    >
                        <RefreshCw
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                        />
                        <span className="sr-only">Оновлено: </span>
                        {updatedDate.label}
                    </TooltipTrigger>
                    <TooltipContent>
                        Оновлено · {updatedDate.full}
                    </TooltipContent>
                </Tooltip>
            )}
        </div>
    );
};

export default CollectionDates;
