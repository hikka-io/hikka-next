import { ChevronLeft, ChevronRight, Download } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

import { type Card, cardNames } from './card-list';
import { Dot } from './dot';

type PagerProps = {
    card: Card;
    detail?: string;
    previous?: () => void;
    next?: () => void;
    className?: string;
};

export function CardPager({
    card,
    detail,
    previous,
    next,
    className,
}: PagerProps) {
    const multiple = Boolean(previous || next);
    return (
        <div
            className={cn(
                'flex w-[min(17rem,100%)] items-center gap-3 text-sm',
                multiple ? 'justify-between' : 'justify-center',
                className,
            )}
        >
            {multiple && (
                <Button
                    variant="outline"
                    size="icon-md"
                    aria-label="Попередня картка"
                    disabled={!previous}
                    onClick={previous}
                >
                    <ChevronLeft aria-hidden />
                </Button>
            )}
            <span
                aria-live="polite"
                aria-atomic="true"
                className="inline-flex items-center gap-2 text-center max-[360px]:gap-1 max-[360px]:text-xs"
            >
                {cardNames[card]}
                {detail && (
                    <>
                        <Dot />
                        <span className="whitespace-nowrap text-muted-foreground tabular-nums">
                            {detail}
                        </span>
                    </>
                )}
            </span>
            {multiple && (
                <Button
                    variant="outline"
                    size="icon-md"
                    aria-label="Наступна картка"
                    disabled={!next}
                    onClick={next}
                >
                    <ChevronRight aria-hidden />
                </Button>
            )}
        </div>
    );
}

export function SaveCardButton({
    disabled,
    onClick,
}: {
    disabled: boolean;
    onClick: () => void;
}) {
    return (
        <Button size="md" disabled={disabled} onClick={onClick}>
            <Download aria-hidden />
            <span>
                Зберегти <span className="max-[360px]:sr-only">PNG</span>
            </span>
        </Button>
    );
}
