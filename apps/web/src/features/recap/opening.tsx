import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Pause, X } from 'lucide-react';

import MaterialSymbolsPlayArrowRounded from '@/components/icons/material-symbols/MaterialSymbolsPlayArrowRounded';
import { Button } from '@/components/ui/button';
import Spinner from '@/components/ui/spinner';
import { loadOpening } from '@/utils/api/anime-themes';

import { Dot } from './dot';

type State =
    | 'idle'
    | 'loading'
    | 'playing'
    | 'paused'
    | 'blocked'
    | 'missing'
    | 'error';

const notices = {
    blocked: 'Натисни ще раз, щоб відтворити.',
    missing: 'На AnimeThemes немає цієї версії.',
    error: 'Не вдалося відтворити. Спробуй ще раз.',
};

const playerStatus: Partial<Record<State, string>> = {
    loading: 'Завантаження…',
    blocked: 'Натисни ще раз',
    error: 'Спробуй ще раз',
};

export default function Opening({
    slug,
    title,
    spotify,
    revealed,
}: {
    slug: string;
    title: string;
    spotify?: string | null;
    revealed: boolean;
}) {
    const client = useQueryClient();
    const player = useRef<HTMLAudioElement>(null);
    const request = useRef<AbortController | null>(null);
    const [state, setState] = useState<State>('idle');
    const [position, setPosition] = useState<{
        root: Element;
        inView: boolean;
    }>();
    const [artist, setArtist] = useState('');
    const [progress, setProgress] = useState(0);
    const direct = spotify && /^https:\/\/open\.spotify\.com\//.test(spotify);
    const music = direct
        ? spotify
        : `https://music.youtube.com/search?q=${encodeURIComponent(title)}`;

    const stop = useCallback((audio: HTMLAudioElement) => {
        request.current?.abort();
        request.current = null;
        if (!audio.paused) audio.pause();
    }, []);

    useEffect(() => {
        const audio = player.current;
        const row = audio?.parentElement;
        if (!row) return;
        const root = row.closest('.recap');
        // Keep the mini player outside the transformed, sticky winner card.
        const observer = new IntersectionObserver(
            (entries) => {
                const entry = entries.at(-1);
                if (root && entry)
                    setPosition({
                        root,
                        inView: entry.intersectionRatio >= 0.5,
                    });
            },
            { rootMargin: '-64px 0px 0px', threshold: 0.5 },
        );
        observer.observe(row);
        return () => {
            observer.disconnect();
            stop(audio);
        };
    }, [stop]);

    async function toggle() {
        const audio = player.current;
        if (!audio) return;
        if (!request.current && !audio.paused) {
            audio.pause();
            return;
        }
        if (request.current) {
            stop(audio);
            setState('idle');
            return;
        }
        const controller = new AbortController();
        request.current = controller;
        setState('loading');
        try {
            if (!audio.src) {
                const match = await loadOpening(
                    client,
                    slug,
                    title,
                    controller.signal,
                );
                if (controller.signal.aborted) return;
                if (!match) {
                    setState('missing');
                    return;
                }
                setArtist(match.artist);
                audio.src = match.url;
            }
            if (audio.error) audio.load();
            await audio.play();
        } catch (error) {
            if (!controller.signal.aborted) {
                // Some browsers require a new gesture after the async lookup.
                setState(
                    error instanceof DOMException &&
                        error.name === 'NotAllowedError'
                        ? 'blocked'
                        : 'error',
                );
            }
        } finally {
            if (request.current === controller) request.current = null;
        }
    }

    function close() {
        const audio = player.current;
        if (!audio) return;
        stop(audio);
        audio.currentTime = 0;
        setProgress(0);
        setState('idle');
    }

    const control = (
        <Button
            variant="outline"
            size="icon-md"
            className="op-b"
            disabled={state === 'missing'}
            aria-label={
                state === 'playing'
                    ? 'Призупинити опенінґ'
                    : state === 'loading'
                      ? 'Скасувати завантаження опенінґу'
                      : `Слухати опенінґ «${title}» на AnimeThemes`
            }
            onClick={toggle}
        >
            {progress > 0 && (
                <svg aria-hidden className="op-progress" viewBox="0 0 40 40">
                    <circle
                        cx="20"
                        cy="20"
                        r="19"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        pathLength="1"
                        strokeDasharray="1"
                        strokeDashoffset={1 - progress}
                    />
                </svg>
            )}
            {state === 'loading' ? (
                <Spinner size="sm" />
            ) : state === 'playing' ? (
                <Pause aria-hidden className="fill-current" />
            ) : (
                <MaterialSymbolsPlayArrowRounded aria-hidden />
            )}
        </Button>
    );

    const floating =
        position &&
        (!position.inView || !revealed) &&
        state !== 'idle' &&
        state !== 'missing';

    return (
        <div className="op">
            {/* biome-ignore lint/a11y/useMediaCaption: AnimeThemes supplies only the song audio. The track and artist are displayed beside the control. */}
            <audio
                ref={player}
                preload="none"
                onPlaying={() => setState('playing')}
                onPause={() =>
                    setState((s) => (s === 'playing' ? 'paused' : s))
                }
                onError={() => setState('error')}
                onEnded={() => {
                    setState('idle');
                    setProgress(0);
                }}
                onTimeUpdate={({ currentTarget }) => {
                    if (currentTarget.duration)
                        setProgress(
                            currentTarget.currentTime / currentTarget.duration,
                        );
                }}
            />
            {control}
            <div className="min-w-0">
                <b>{title}</b>
                <small className="flex items-center gap-x-1.5">
                    <span className="wrap-anywhere min-w-0">
                        {artist || 'Опенінґ'}
                    </span>
                    <Dot />
                    <a
                        href={music}
                        className="inline-flex shrink-0 items-center gap-1 hover:text-foreground"
                        aria-label={
                            direct
                                ? `Відкрити опенінґ «${title}» у Spotify`
                                : `Знайти опенінґ «${title}» у YouTube Music`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        {direct ? 'Spotify' : 'YouTube Music'}
                        <ExternalLink className="size-3" aria-hidden />
                    </a>
                </small>
                <span
                    role="status"
                    className="block text-muted-foreground text-xs"
                >
                    {(state === 'missing' ||
                        state === 'error' ||
                        state === 'blocked') &&
                        notices[state]}
                </span>
            </div>
            {floating &&
                createPortal(
                    <aside className="op-mini" aria-label="Опенінґ тайтлу року">
                        {control}
                        <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 font-medium text-sm leading-tight">
                                {title}
                            </p>
                            <p className="truncate text-muted-foreground text-xs">
                                {playerStatus[state] || artist || 'Опенінґ'}
                            </p>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Зупинити й закрити плеєр"
                            className="text-muted-foreground hover:text-foreground"
                            onClick={close}
                        >
                            <X aria-hidden />
                        </Button>
                    </aside>,
                    position.root,
                )}
        </div>
    );
}
