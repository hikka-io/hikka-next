import {
    type CSSProperties,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import type { DigestResponse } from '@hikka/api';

import CardCanvas from './card-canvas';
import { CardPager, SaveCardButton } from './card-controls';
import { type Card, cardNames, recapCards } from './card-list';
import GallerySkeleton, { CardSkeleton } from './gallery-skeleton';
import { saveCard } from './save-card';
import { selectRecap } from './use-recap';

type Props = {
    username: string;
    owner: boolean;
    digest?: DigestResponse;
    error: boolean;
    position: number;
    select: (index: number) => void;
    onNavigationChange: (enabled: boolean) => void;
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
    onNavigationChange,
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

    const cards = recap?.summary.success ? recapCards(recap.summary.data) : [];
    const multiple = !error && cards.length > 1;
    useEffect(() => {
        if (!multiple) return;
        onNavigationChange(true);
        return () => onNavigationChange(false);
    }, [multiple, onNavigationChange]);

    if (error || recap?.summary.success === false)
        return (
            <p role="alert" className="px-10 py-20 text-center text-white">
                Не вдалося завантажити картки. Спробуй ще раз.
            </p>
        );
    if (!recap?.summary.success) return <GallerySkeleton />;

    const data = recap.summary.data;
    const current = wrap(position, cards.length);
    const selected = cards[current];
    const ready =
        painted?.card === selected && painted.position === position
            ? painted.success
            : undefined;

    return (
        <section
            aria-roledescription="карусель"
            aria-label="Картки підсумків"
            className="recap-gallery"
        >
            <div className="flex h-10 justify-end pr-17">
                <div className="pointer-events-auto">
                    <SaveCardButton
                        disabled={!ready}
                        onClick={() =>
                            saveCard(
                                stage.current?.querySelector(
                                    '[data-active="true"] canvas',
                                ),
                                selected,
                            )
                        }
                    />
                </div>
            </div>
            <div
                ref={stage}
                className="recap-gallery-stage"
                data-wide={selected === 'scores'}
                aria-busy={ready === undefined}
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
                            className="recap-slide"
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
                            {active && ready === false ? (
                                <span
                                    role="alert"
                                    className="block px-6 text-center text-muted-foreground"
                                >
                                    Не вдалося створити картку.
                                </span>
                            ) : (
                                nearby && (
                                    <>
                                        <CardSkeleton />
                                        <CardCanvas
                                            data={data}
                                            owner={owner}
                                            username={username}
                                            updated={recap.updated}
                                            card={card}
                                            preview
                                            thumbnail={!active}
                                            onRender={
                                                active ? onRender : undefined
                                            }
                                            className="absolute inset-0 size-full"
                                        />
                                    </>
                                )
                            )}
                        </button>
                    );
                })}
            </div>
            <CardPager
                className="pointer-events-auto mx-auto h-10 w-[clamp(13.5rem,100%-6.5rem,17rem)] max-w-[calc(100%-2rem)] max-[380px]:gap-1"
                card={selected}
                detail={
                    multiple ? `${current + 1} з ${cards.length}` : undefined
                }
                previous={multiple ? () => select(position - 1) : undefined}
                next={multiple ? () => select(position + 1) : undefined}
            />
        </section>
    );
}
