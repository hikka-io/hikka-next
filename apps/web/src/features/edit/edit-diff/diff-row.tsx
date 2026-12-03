import type { FC, ReactNode } from 'react';

import { Eye, EyeOff } from 'lucide-react';

import { cn } from '@/utils/cn';

import type { SpoilerChange } from './spoiler-change';
import { DiffStatus } from './types';

type Props = {
    status: DiffStatus;
    title?: string;
    current: ReactNode;
    proposed: ReactNode;
    /** Only the spoiler was changed. */
    spoilerChange?: SpoilerChange;
    /** The whole item of the current version is a spoiler. */
    currentSpoiler?: boolean;
    /** The whole item of the new version is a spoiler. */
    proposedSpoiler?: boolean;
};

type SideName = 'current' | 'proposed';

const { ADDED, CHANGED, REMOVED } = DiffStatus;

const STYLES: Partial<Record<DiffStatus, string>> = {
    [ADDED]: 'border-success-border bg-success',
    [CHANGED]: 'border-info-border bg-info',
    [REMOVED]: 'border-destructive-border bg-destructive',
};

const MARKERS: Partial<Record<DiffStatus, { sign: string; title: string }>> = {
    [ADDED]: { sign: '+', title: 'Додано' },
    [CHANGED]: { sign: '~', title: 'Змінено' },
    [REMOVED]: { sign: '−', title: 'Видалено' },
};

/** Gray marks the side with the spoiler, blue the one without it. */
const SPOILER_STYLE = 'border-border bg-muted/50';

/** Whether this side of the row has the spoiler. */
const getSideSpoiler = (
    side: SideName,
    spoilerChange: SpoilerChange | undefined,
    itemSpoiler: boolean,
) => {
    if (spoilerChange === 'added') {
        return side === 'proposed';
    }

    if (spoilerChange === 'removed') {
        return side === 'current';
    }

    if (spoilerChange === 'changed') {
        return true;
    }

    return itemSpoiler;
};

const getSideStyle = (
    status: DiffStatus | undefined,
    spoilerChange: SpoilerChange | undefined,
    isSpoiler: boolean,
) => {
    if (spoilerChange && isSpoiler) {
        return SPOILER_STYLE;
    }

    if (spoilerChange) {
        return STYLES[CHANGED];
    }

    if (status) {
        return STYLES[status];
    }

    return undefined;
};

/** Crossed eye marks a spoiler, open eye a version without it. */
const SpoilerIcon: FC<{ isSpoiler: boolean }> = ({ isSpoiler }) => {
    let Icon = Eye;
    let title = 'Без спойлера';
    let marker = 'shown';

    if (isSpoiler) {
        Icon = EyeOff;
        title = 'Під спойлером';
        marker = 'hidden';
    }

    return (
        <span
            title={title}
            data-spoiler-marker={marker}
            className="absolute top-2 right-2 text-muted-foreground"
        >
            <Icon aria-hidden className="size-4" />
            <span className="sr-only">{title}</span>
        </span>
    );
};

const Side: FC<{
    side: SideName;
    status?: DiffStatus;
    spoilerChange?: SpoilerChange;
    /** The whole item of this version is a spoiler. */
    itemSpoiler?: boolean;
    label: string;
    className?: string;
    children: ReactNode;
}> = ({
    side,
    status,
    spoilerChange,
    itemSpoiler,
    label,
    className,
    children,
}) => {
    const marker = status && MARKERS[status];
    const isSpoiler = getSideSpoiler(side, spoilerChange, Boolean(itemSpoiler));

    // Both versions are marked when only the spoiler was changed
    const showIcon = Boolean(spoilerChange) || isSpoiler;

    return (
        <section
            aria-label={label}
            className={cn(
                'relative flex min-w-0 gap-2 rounded-md border border-transparent p-2',
                getSideStyle(status, spoilerChange, isSpoiler),
                showIcon && 'pr-8',
                className,
            )}
        >
            <span
                title={spoilerChange ? undefined : marker?.title}
                className="w-4 shrink-0 select-none text-center font-mono text-muted-foreground text-sm"
            >
                {!spoilerChange && (
                    <>
                        <span aria-hidden>{marker?.sign}</span>
                        <span className="sr-only">{marker?.title}</span>
                    </>
                )}
            </span>
            {showIcon && <SpoilerIcon isSpoiler={isSpoiler} />}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
                {marker && (
                    <span className="text-muted-foreground text-xs md:hidden">
                        {label}
                    </span>
                )}
                {children}
            </div>
        </section>
    );
};

/** Aligned pair: current version on the left (or above), new on the right. */
const DiffRow: FC<Props> = ({
    status,
    title,
    current,
    proposed,
    spoilerChange,
    currentSpoiler,
    proposedSpoiler,
}) => {
    const hasCurrent = status !== ADDED;
    const hasProposed = status !== REMOVED;
    // Stacked layout would show the same block twice
    const isUnchanged = status === DiffStatus.UNCHANGED;

    return (
        <div
            data-diff-status={status}
            data-diff-spoiler={spoilerChange}
            className="flex flex-col gap-1"
        >
            {title && (
                <span className="px-2 font-medium text-muted-foreground text-sm">
                    {title}
                </span>
            )}
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {hasCurrent ? (
                    <Side
                        side="current"
                        status={status}
                        spoilerChange={spoilerChange}
                        itemSpoiler={currentSpoiler}
                        label="Поточна версія"
                    >
                        {current}
                    </Side>
                ) : (
                    <div className="hidden md:block" />
                )}
                {hasProposed && (
                    <Side
                        side="proposed"
                        status={status}
                        spoilerChange={spoilerChange}
                        itemSpoiler={proposedSpoiler}
                        label="Нова версія"
                        className={isUnchanged ? 'hidden md:flex' : undefined}
                    >
                        {proposed}
                    </Side>
                )}
            </div>
        </div>
    );
};

export default DiffRow;
