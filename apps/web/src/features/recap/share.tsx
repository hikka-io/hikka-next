import {
    type CSSProperties,
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Download, Link2 } from 'lucide-react';
import { useInView } from 'react-intersection-observer';
import { toast } from 'sonner';

import { updateDigestPrivacyMutation } from '@hikka/api';
import { MUTATION_META_SKIP_ERROR_TOAST } from '@hikka/core';

import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { writeDigestPrivacy } from '@/utils/api/invalidate-content-state';

import CardCanvas, { type CardSource } from './card-canvas';
import { type Card, cardNames, recapCards } from './cards';
import { Dot } from './elements';
import { clamp } from './format';
import { RECAP_NAME } from './queries';
import { useProgress } from './use-progress';

type Props = CardSource & { hiddenDigest: boolean };

export default function Share({ hiddenDigest, ...source }: Props) {
    const { username, data, owner } = source;
    const { ref, progress, seek } = useProgress(0);
    const { ref: observe, inView } = useInView({
        rootMargin: '1000px',
        triggerOnce: true,
    });
    const [rendered, setRendered] = useState<Partial<Record<Card, boolean>>>(
        {},
    );
    const onRender = useCallback((card: Card, success: boolean) => {
        setRendered((previous) => ({ ...previous, [card]: success }));
        if (!success) toast.error('Не вдалося створити картку.');
    }, []);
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
    const cards = recapCards(data);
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
            <div ref={observe} className="stage sh-stage">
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
                                    {/* Render one at a time near the end of the story. */}
                                    <CardCanvas
                                        {...source}
                                        card={key}
                                        enabled={
                                            inView &&
                                            (i === 0 ||
                                                rendered[cards[i - 1]] !==
                                                    undefined)
                                        }
                                        onRender={onRender}
                                    />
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
                            disabled={!rendered[selected]}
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
