import { type CSSProperties, useEffect, useRef, useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
    ArrowBigUp,
    ChevronLeft,
    ChevronRight,
    Download,
    Link2,
} from 'lucide-react';
import { toast } from 'sonner';

import { updateDigestPrivacyMutation } from '@hikka/api';
import { MUTATION_META_SKIP_ERROR_TOAST } from '@hikka/core';

import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useSessionUI } from '@/services/session';
import { writeDigestPrivacy } from '@/utils/api/invalidate-content-state';

import { type Card, cardMint, cardNames, drawCard } from './cards';
import { Dot } from './elements';
import { clamp } from './format';
import { RECAP_NAME } from './queries';
import type { Recap } from './types';
import { useProgress } from './use-progress';

type Props = {
    username: string;
    data: Recap;
    hiddenDigest: boolean;
    owner: boolean;
    updated: number;
    comment: boolean;
};

export default function Share({
    username,
    data,
    hiddenDigest,
    owner,
    updated,
    comment,
}: Props) {
    const { ref, progress, seek } = useProgress(0);
    const {
        preferences: { title_language, name_language },
    } = useSessionUI();
    const [ready, setReady] = useState<Card[]>([]);
    const client = useQueryClient();
    const privacy = useMutation({
        ...updateDigestPrivacyMutation(),
        meta: MUTATION_META_SKIP_ERROR_TOAST,
        onSuccess: (result) => {
            writeDigestPrivacy(client, { username, name: RECAP_NAME }, result);
            toast.success(
                result.private
                    ? 'Підсумки бачиш лише ти.'
                    : 'Підсумки доступні всім за посиланням і в профілі.',
            );
        },
        onError: () =>
            toast.error('Не вдалося змінити видимість. Спробуй ще раз.'),
    });
    const cards: Card[] = ['summary'];
    if (data.persona?.traits.length) cards.push('persona');
    if (data.activity?.days) cards.push('year');
    if (comment) cards.push('comment');
    if (data.scores?.compared) cards.push('scores');
    const last = cards.length - 1;
    const position = clamp((progress - 0.05) / 0.9) * last;
    const index = Math.round(position);
    const selected = cards[index];
    const container = useRef<HTMLFieldSetElement>(null);
    const touch = useRef<{ x: number; y: number } | undefined>(undefined);
    function choose(i: number) {
        if (!last || i < 0 || i > last) return;
        seek(0.05 + 0.9 * (i / last));
    }

    useEffect(() => {
        const host = container.current;
        if (!host?.contains(document.activeElement)) return;
        host.querySelectorAll('button')[index]?.focus({ preventScroll: true });
    }, [index]);

    // Pre-render close to the story, yielding between exports to keep scroll smooth.
    useEffect(() => {
        const host = container.current;
        if (!host) return;
        let cancelled = false;
        async function renderCards() {
            if (!host) return;
            setReady([]);
            for (const canvas of host.querySelectorAll('canvas')) {
                const key = canvas.dataset.card as Card;
                await new Promise((resolve) => requestAnimationFrame(resolve));
                if (cancelled) return;
                try {
                    const buffer = document.createElement('canvas');
                    const vote = canvas.querySelector('svg');
                    await drawCard(buffer, key, data, username, {
                        updated,
                        title_language,
                        name_language,
                        owner,
                        upvote: vote
                            ? `data:image/svg+xml,${encodeURIComponent(vote.outerHTML)}`
                            : undefined,
                    });
                    if (cancelled) return;
                    canvas.width = buffer.width;
                    canvas.height = buffer.height;
                    canvas.getContext('2d')?.drawImage(buffer, 0, 0);
                    setReady((current) => [...current, key]);
                } catch {
                    if (!cancelled) toast.error('Не вдалося створити картку.');
                }
            }
        }
        const observer = new IntersectionObserver(
            (entries) => {
                if (!entries.at(-1)?.isIntersecting) return;
                observer.disconnect();
                void renderCards();
            },
            { rootMargin: '1000px' },
        );
        observer.observe(host);
        return () => {
            cancelled = true;
            observer.disconnect();
        };
    }, [data, username, title_language, name_language, owner, updated]);

    function save() {
        const canvas = container.current?.querySelector<HTMLCanvasElement>(
            `canvas[data-card="${selected}"]`,
        );
        canvas?.toBlob(async (blob) => {
            if (!blob) {
                toast.error('Не вдалося зберегти картку.');
                return;
            }
            const filename = `hikka-2026-${selected}.png`;
            const file = new File([blob], filename, { type: 'image/png' });
            if (
                matchMedia('(pointer:coarse)').matches &&
                navigator.canShare?.({ files: [file] })
            ) {
                try {
                    await navigator.share({
                        files: [file],
                        title: 'Підсумки 2026 на Hikka',
                    });
                    return;
                } catch (error) {
                    if (
                        error instanceof DOMException &&
                        error.name === 'AbortError'
                    )
                        return;
                }
            }
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 30000);
        });
    }
    async function copy() {
        try {
            await navigator.clipboard.writeText(
                location.origin + location.pathname,
            );
            toast.success('Посилання скопійовано.');
        } catch {
            toast.error('Скопіюй адресу сторінки з браузера.');
        }
    }
    return (
        <section className="sh" ref={ref}>
            <div className="stage sh-stage">
                <div className="w sh-top">
                    <h2>
                        {owner
                            ? 'Забери рік із собою'
                            : `Підсумки @${username}`}
                    </h2>
                </div>
                <fieldset
                    className="cf"
                    aria-label="Картки для поширення"
                    ref={container}
                    onTouchStart={(e) => {
                        const t = e.touches[0];
                        touch.current =
                            e.touches.length === 1
                                ? { x: t.clientX, y: t.clientY }
                                : undefined;
                    }}
                    onTouchEnd={(e) => {
                        if (!touch.current) return;
                        const dx =
                            e.changedTouches[0].clientX - touch.current.x;
                        const dy =
                            e.changedTouches[0].clientY - touch.current.y;
                        if (Math.abs(dx) > Math.max(45, Math.abs(dy)))
                            choose(index - Math.sign(dx));
                        touch.current = undefined;
                    }}
                    onKeyDown={(e) => {
                        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')
                            return;
                        e.preventDefault();
                        choose(index + (e.key === 'ArrowLeft' ? -1 : 1));
                    }}
                >
                    {cards.map((key, i) => {
                        const distance = i - position;
                        const away = clamp(Math.abs(distance));
                        return (
                            <button
                                type="button"
                                key={key}
                                className={i === index ? 'cf-c on' : 'cf-c'}
                                aria-pressed={i === index}
                                aria-label={cardNames[key]}
                                tabIndex={i === index ? 0 : -1}
                                onClick={() => choose(i)}
                                style={
                                    {
                                        transform: `translateX(calc(-50% + ${distance} * (var(--ch) * .69 + var(--gap)))) scale(${1 - 0.1 * away})`,
                                        '--opacity': 1 - away * 0.58,
                                        zIndex: i === index ? 2 : 1,
                                    } as CSSProperties
                                }
                            >
                                <span
                                    className={
                                        key === 'scores'
                                            ? 'card c-cr'
                                            : 'card c-st'
                                    }
                                >
                                    <canvas data-card={key}>
                                        {key === 'comment' && (
                                            <ArrowBigUp
                                                aria-hidden
                                                size={128}
                                                color={cardMint}
                                                fill={cardMint}
                                            />
                                        )}
                                    </canvas>
                                </span>
                            </button>
                        );
                    })}
                </fieldset>
                <div className="w share-tools">
                    <div className="share-select">
                        {last > 0 && (
                            <Button
                                variant="outline"
                                size="icon-md"
                                aria-label="Попередня картка"
                                disabled={!index}
                                onClick={() => choose(index - 1)}
                            >
                                <ChevronLeft aria-hidden />
                            </Button>
                        )}
                        <span
                            aria-live="polite"
                            className="inline-flex items-center gap-2"
                        >
                            {cardNames[selected]} <Dot />
                            <span className="text-muted-foreground tabular-nums">
                                {selected === 'scores' ? '4:5' : '9:16'}
                            </span>
                        </span>
                        {last > 0 && (
                            <Button
                                variant="outline"
                                size="icon-md"
                                aria-label="Наступна картка"
                                disabled={index === last}
                                onClick={() => choose(index + 1)}
                            >
                                <ChevronRight aria-hidden />
                            </Button>
                        )}
                    </div>
                    <div className="share-actions">
                        <Button
                            size="md"
                            disabled={!ready.includes(selected)}
                            onClick={save}
                        >
                            <Download aria-hidden />
                            <span>
                                Зберегти{' '}
                                <span className="max-[360px]:sr-only">PNG</span>
                            </span>
                        </Button>
                        {!hiddenDigest && (
                            <Button variant="outline" size="md" onClick={copy}>
                                <Link2 aria-hidden />
                                <span>
                                    Копіювати{' '}
                                    <span className="max-sm:sr-only">
                                        посилання
                                    </span>
                                </span>
                            </Button>
                        )}
                    </div>
                    {owner && (
                        <label
                            htmlFor="recap-public"
                            className="inline-flex items-center gap-3 text-pretty"
                        >
                            <Switch
                                id="recap-public"
                                checked={!hiddenDigest}
                                disabled={privacy.isPending}
                                onCheckedChange={(checked) =>
                                    privacy.mutate({
                                        path: { name: RECAP_NAME },
                                        body: { private: !checked },
                                    })
                                }
                            />
                            Показувати підсумки у профілі та за посиланням
                        </label>
                    )}
                </div>
            </div>
        </section>
    );
}
