import { type FC, useState } from 'react';

import type { ReviewStatsResponse } from '@hikka/api';
import { getReviewTotal, getReviewVerdict, type Verdict } from '@hikka/core';

import Card from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import SegmentedBar from '@/components/ui/segmented-bar';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/utils/cn';

import { REVIEW_VERDICTS } from './review-verdicts';

const BAR_CLASS: Record<Verdict, string> = {
    yes: 'bg-success-foreground',
    maybe: 'bg-warning-foreground',
    no: 'bg-destructive-foreground',
};

const ACTIVE_CLASS: Record<Verdict, string> = {
    yes: 'border-success-foreground/40 bg-success-foreground/15 text-success-foreground',
    maybe: 'border-warning-foreground/40 bg-warning-foreground/15 text-warning-foreground',
    no: 'border-destructive-foreground/40 bg-destructive-foreground/15 text-destructive-foreground',
};

type Props = {
    stats: ReviewStatsResponse;
    value: Verdict | null;
    onChange: (verdict: Verdict | null) => void;
    /** Show one author's verdicts across titles. */
    singleAuthor?: boolean;
    className?: string;
};

const ReviewStatsCard: FC<Props> = ({
    stats,
    value,
    onChange,
    singleAuthor,
    className,
}) => {
    const [hovered, setHovered] = useState<Verdict | null>(null);

    const total = getReviewTotal(stats);
    if (!total) return null;

    const share = (v: Verdict) =>
        `${Math.round(((stats[v] ?? 0) / total) * 100)}%`;
    const highlight = hovered ?? (singleAuthor ? value : null);
    const selected =
        singleAuthor &&
        (highlight
            ? REVIEW_VERDICTS.find((option) => option.value === highlight)
            : REVIEW_VERDICTS.reduce((leading, option) =>
                  (stats[option.value] ?? 0) > (stats[leading.value] ?? 0)
                      ? option
                      : leading,
              ));

    return (
        <Card
            className={cn(
                'gap-3 p-3',
                !singleAuthor && 'sm:flex-row sm:items-center',
                className,
            )}
        >
            <div className="flex min-w-0 items-center gap-3 sm:flex-1">
                <SegmentedBar
                    className={
                        singleAuthor
                            ? 'w-[30%] max-w-40 shrink-0'
                            : 'w-24 shrink-0 sm:w-40'
                    }
                    dimmedKey={highlight}
                    segments={REVIEW_VERDICTS.map((option) => ({
                        key: option.value,
                        count: stats[option.value] ?? 0,
                        className: BAR_CLASS[option.value],
                    }))}
                />
                <span
                    className={cn(
                        'font-medium text-sm',
                        !singleAuthor && 'truncate',
                    )}
                >
                    {selected
                        ? `${share(selected.value)} «${selected.label}»`
                        : getReviewVerdict(stats)}
                </span>
            </div>
            <div
                className={cn(
                    'grid grid-cols-3 gap-2',
                    !singleAuthor && 'sm:flex sm:shrink-0',
                )}
            >
                {REVIEW_VERDICTS.map((option) => {
                    const { value: v, icon: Icon } = option;
                    const count = stats[v] ?? 0;
                    const isActive = value === v;
                    const name = singleAuthor
                        ? `«${option.label}»`
                        : option.statsLabel;

                    return (
                        <Tooltip key={v}>
                            <TooltipTrigger
                                render={
                                    <Chip
                                        aria-pressed={isActive}
                                        aria-label={`${name}: ${count}`}
                                        onClick={() =>
                                            onChange(isActive ? null : v)
                                        }
                                        onMouseEnter={() => setHovered(v)}
                                        onMouseLeave={() => setHovered(null)}
                                        // Keyboard users get the same bar highlight.
                                        onFocus={() => setHovered(v)}
                                        onBlur={() => setHovered(null)}
                                        className={cn(
                                            'w-full justify-center border border-transparent tabular-nums sm:w-auto',
                                            isActive
                                                ? ACTIVE_CLASS[v]
                                                : 'bg-secondary/40 text-muted-foreground hover:bg-accent',
                                        )}
                                    />
                                }
                            >
                                <Icon className="size-4 shrink-0" />
                                {count}
                            </TooltipTrigger>
                            <TooltipContent
                                side="bottom"
                                className="flex items-center gap-1.5"
                            >
                                {name}
                                <div className="size-1 shrink-0 rounded-full bg-current opacity-50" />
                                {share(v)}
                            </TooltipContent>
                        </Tooltip>
                    );
                })}
            </div>
        </Card>
    );
};

export default ReviewStatsCard;
