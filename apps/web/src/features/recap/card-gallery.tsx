import {
    type CSSProperties,
    useCallback,
    useMemo,
    useRef,
    useState,
} from 'react';

import { ChevronLeft, ChevronRight, Download } from 'lucide-react';

import type { DigestResponse } from '@hikka/api';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

import CardCanvas from './card-canvas';
import { type Card, cardNames, recapCards } from './card-list';
import { Dot } from './elements';
import { saveCard } from './save-card';
import { CardCover } from './stitches';
import { selectRecap } from './use-recap';
import './card-gallery.css';

type Props = {
    username: string;
    owner: boolean;
    digest?: DigestResponse;
    error: boolean;
    position: number;
    select: (index: number) => void;
};

const colors = {
    summary: 'text-violet-400',
    persona: 'text-fuchsia-400',
    year: 'text-pink-400',
    comment: 'text-emerald-400',
    scores: 'text-blue-400',
};

function wrap(index: number, length: number) {
    return ((index % length) + length) % length;
}

export default function CardGallery({
    username,
    owner,
    digest,
    error,
    position,
    select,
}: Props) {
    const recap = useMemo(() => digest && selectRecap(digest), [digest]);
    const stage = useRef<HTMLDivElement>(null);
    const [painted, setPainted] = useState<{
        card: Card;
        position: number;
        success: boolean;
    }>();
    const onRender = useCallback(
        (card: Card, success: boolean) => {
            setPainted({ card, position, success });
        },
        [position],
    );

    if (error || recap?.summary.success === false)
        return (
            <p
                role="alert"
                className="px-10 py-16 text-center text-muted-foreground"
            >
                Не вдалося завантажити картки. Спробуй ще раз.
            </p>
        );
    if (!recap?.summary.success)
        return (
            <div role="status" className="recap-gallery-loading">
                <span className="sr-only">Завантаження карток…</span>
                <div className="relative aspect-9/16 h-4/5 overflow-hidden rounded-xl bg-black text-violet-400 motion-safe:animate-pulse">
                    <CardCover front />
                </div>
            </div>
        );

    const data = recap.summary.data;
    const cards = recapCards(data);
    const current = wrap(position, cards.length);
    const selected = cards[current];
    const ready =
        painted?.card === selected && painted.position === position
            ? painted.success
            : undefined;
    const multiple = cards.length > 1;

    return (
        <section
            aria-roledescription="карусель"
            aria-label="Картки підсумків"
            className="recap-gallery"
        >
            <div
                className="flex h-12 items-center gap-2 px-4 pr-12 text-muted-foreground text-sm"
                aria-live="polite"
                aria-atomic="true"
            >
                <span className="shrink-0 font-semibold text-foreground">
                    {cardNames[selected]}
                </span>
                <Dot />
                <span className="truncate">@{username}</span>
                <span className="sr-only">
                    {current + 1} з {cards.length}
                </span>
            </div>
            <div
                ref={stage}
                className="recap-gallery-stage"
                data-wide={selected === 'scores'}
            >
                {cards.map((card, i) => {
                    const half = Math.floor(cards.length / 2);
                    const distance =
                        cards.length === 2
                            ? i - current
                            : wrap(i - current + half, cards.length) - half;
                    const active = distance === 0;
                    const nearby = Math.abs(distance) <= 1;
                    return (
                        <button
                            type="button"
                            key={card}
                            className={cn('recap-slide', colors[card])}
                            style={{ '--distance': distance } as CSSProperties}
                            data-active={active}
                            data-wide={card === 'scores'}
                            aria-label={cardNames[card]}
                            aria-current={active ? 'true' : undefined}
                            aria-hidden={!nearby}
                            tabIndex={-1}
                            disabled={!nearby}
                            onClick={() =>
                                !active && select(position + distance)
                            }
                        >
                            <CardCover front />
                            {nearby && (
                                <CardCanvas
                                    data={data}
                                    owner={owner}
                                    username={username}
                                    updated={recap.updated}
                                    card={card}
                                    preview
                                    thumbnail={!active}
                                    onRender={active ? onRender : undefined}
                                    className="absolute inset-0 size-full"
                                />
                            )}
                        </button>
                    );
                })}
            </div>
            {multiple && (
                <fieldset
                    className="flex h-9 items-center justify-center"
                    aria-label="Обрати картку"
                >
                    {cards.map((card, i) => (
                        <button
                            type="button"
                            key={card}
                            aria-label={cardNames[card]}
                            aria-pressed={current === i}
                            onClick={() => {
                                if (current !== i) select(i);
                            }}
                            className={cn(
                                'group grid size-8 place-items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                colors[card],
                            )}
                        >
                            <svg
                                aria-hidden
                                viewBox="0 0 16 16"
                                className="size-3.5 scale-50 opacity-40 transition-all group-hover:scale-90 group-hover:opacity-90 group-aria-pressed:scale-100 group-aria-pressed:opacity-100 motion-reduce:transition-none"
                                stroke="currentColor"
                                strokeWidth="3.5"
                                strokeLinecap="round"
                            >
                                <path d="M3 13L13 3" opacity=".6" />
                                <path d="M3 3L13 13" />
                            </svg>
                        </button>
                    ))}
                </fieldset>
            )}
            <div
                className={cn(
                    'flex items-center justify-center gap-2 px-3 pb-4 sm:gap-4',
                    !multiple && 'pt-4',
                )}
            >
                {multiple && (
                    <Button
                        variant="outline"
                        size="icon-md"
                        aria-label="Попередня картка"
                        onClick={() => select(position - 1)}
                    >
                        <ChevronLeft aria-hidden />
                    </Button>
                )}
                <Button
                    size="md"
                    disabled={!ready}
                    onClick={() =>
                        saveCard(
                            stage.current?.querySelector(
                                '[data-active="true"] canvas',
                            ),
                            selected,
                        )
                    }
                >
                    <Download aria-hidden />
                    <span>
                        Зберегти{' '}
                        <span className="max-[360px]:sr-only">PNG</span>
                    </span>
                </Button>
                {multiple && (
                    <Button
                        variant="outline"
                        size="icon-md"
                        aria-label="Наступна картка"
                        onClick={() => select(position + 1)}
                    >
                        <ChevronRight aria-hidden />
                    </Button>
                )}
            </div>
            {ready === false && (
                <span
                    role="alert"
                    className="pb-3 text-center text-muted-foreground"
                >
                    Не вдалося створити картку.
                </span>
            )}
        </section>
    );
}
