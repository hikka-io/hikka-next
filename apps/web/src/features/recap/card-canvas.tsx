import { useEffect, useRef } from 'react';

import { ArrowBigUp } from 'lucide-react';

import { useSessionUI } from '@/services/session';

import { type Card, cardMint, cardNames } from './card-list';
import { drawCard } from './cards';
import type { Recap } from './types';

export type CardSource = {
    username: string;
    data: Recap;
    owner: boolean;
    updated: number;
};

type Props = CardSource & {
    card: Card;
    className?: string;
    enabled?: boolean;
    thumbnail?: boolean;
    preview?: boolean;
    onRender?: (card: Card, success: boolean) => void;
};

export default function CardCanvas({
    card,
    className,
    username,
    data,
    owner,
    updated,
    enabled = true,
    thumbnail = false,
    preview = false,
    onRender,
}: Props) {
    const ref = useRef<HTMLCanvasElement>(null);
    const {
        preferences: { title_language, name_language },
    } = useSessionUI();

    useEffect(() => {
        const canvas = ref.current;
        if (!enabled || !canvas) return;
        const controller = new AbortController();
        const { signal } = controller;
        const frame = requestAnimationFrame(async () => {
            const vote = canvas.querySelector('svg');
            try {
                await drawCard(canvas, card, data, username, {
                    updated,
                    title_language,
                    name_language,
                    owner,
                    thumbnail,
                    preview,
                    signal,
                    upvote: vote
                        ? `data:image/svg+xml,${encodeURIComponent(vote.outerHTML)}`
                        : undefined,
                });
                if (!signal.aborted) onRender?.(card, true);
            } catch {
                if (!signal.aborted) onRender?.(card, false);
            }
        });
        return () => {
            cancelAnimationFrame(frame);
            controller.abort();
        };
    }, [
        card,
        data,
        username,
        title_language,
        name_language,
        owner,
        updated,
        enabled,
        thumbnail,
        preview,
        onRender,
    ]);

    return (
        <canvas
            ref={ref}
            data-card={card}
            className={className}
            aria-label={cardNames[card]}
            role="img"
        >
            {card === 'comment' && (
                <ArrowBigUp
                    aria-hidden
                    size={128}
                    color={cardMint}
                    fill={cardMint}
                />
            )}
        </canvas>
    );
}
