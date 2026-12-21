import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Pause, X } from 'lucide-react';

import MaterialSymbolsLibraryMusicRounded from '@/components/icons/material-symbols/MaterialSymbolsLibraryMusicRounded';
import MaterialSymbolsPlayArrowRounded from '@/components/icons/material-symbols/MaterialSymbolsPlayArrowRounded';
import { Button } from '@/components/ui/button';
import Spinner from '@/components/ui/spinner';
import { loadOpening, openingQueryKey } from '@/utils/api/anime-themes';

import { Dot } from './dot';
import type { Recap } from './types';

type State = 'idle' | 'loading' | 'playing' | 'paused' | 'blocked' | 'error';

const notices = {
    blocked: 'Натисни ще раз, щоб відтворити.',
    error: 'Не вдалося відтворити. Спробуй ще раз.',
};

const playerStatus: Partial<Record<State, string>> = {
    loading: 'Завантаження…',
    blocked: 'Натисни ще раз',
    error: 'Спробуй ще раз',
};

export default function Opening({
    slug,
    fallback,
    revealed,
}: {
    slug: string;
    fallback?: NonNullable<Recap['title_of_year']>['opening'];
    revealed: boolean;
}) {
    const { data, isPending } = useQuery({
        queryKey: openingQueryKey(slug),
        queryFn: ({ client, signal }) => loadOpening(client, slug, signal),
    });
    if (isPending) {
        return (
            <div
                className="op h-10 text-muted-foreground text-sm"
                role="status"
            >
                <Spinner size="sm" /> Шукаємо опенінґ…
            </div>
        );
    }
    if (data)
        return <OpeningPlayer key={data.url} {...data} revealed={revealed} />;

    const title = fallback?.title?.trim();
    if (!title) return null;
    return (
        <div className="op">
            <MaterialSymbolsLibraryMusicRounded
                aria-hidden
                className="size-6 shrink-0 text-muted-foreground"
            />
            <div className="min-w-0">
                <TrackInfo title={title} spotify={fallback?.spotify} />
            </div>
        </div>
    );
}

function TrackInfo({
    title,
    artist,
    spotify,
}: {
    title: string;
    artist?: string;
    spotify?: string | null;
}) {
    const direct = spotify && /^https:\/\/open\.spotify\.com\//.test(spotify);
    const search = [title, artist].filter(Boolean).join(' ');
    const music = direct
        ? spotify
        : `https://music.youtube.com/search?q=${encodeURIComponent(search)}`;
    return (
        <>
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
        </>
    );
}

function OpeningPlayer({
    title,
    artist,
    url,
    revealed,
}: {
    title: string;
    artist: string;
    url: string;
    revealed: boolean;
}) {
    const player = useRef<HTMLAudioElement>(null);
    const [state, setState] = useState<State>('idle');
    const [position, setPosition] = useState<{
        root: Element;
        inView: boolean;
    }>();
    const [progress, setProgress] = useState(0);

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
            if (!audio.paused) audio.pause();
        };
    }, []);

    async function toggle() {
        const audio = player.current;
        if (!audio) return;
        if (!audio.paused) {
            audio.pause();
            return;
        }
        setState('loading');
        try {
            if (!audio.src) audio.src = url;
            else if (audio.error) audio.load();
            await audio.play();
        } catch (error) {
            // Pausing or closing while buffering interrupts play().
            if (error instanceof DOMException && error.name === 'AbortError')
                return;
            setState(
                error instanceof DOMException &&
                    error.name === 'NotAllowedError'
                    ? 'blocked'
                    : 'error',
            );
        }
    }

    function close() {
        const audio = player.current;
        if (!audio) return;
        audio.pause();
        audio.currentTime = 0;
        setProgress(0);
        setState('idle');
    }

    const control = (
        <Button
            variant="outline"
            size="icon-md"
            className="op-b"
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
        position && (!position.inView || !revealed) && state !== 'idle';

    return (
        <div className="op">
            {/* biome-ignore lint/a11y/useMediaCaption: AnimeThemes supplies only the song audio. The track and artist are displayed beside the control. */}
            <audio
                ref={player}
                preload="none"
                data-playback={state}
                onPlaying={() => setState('playing')}
                onWaiting={() =>
                    setState((s) => (s === 'playing' ? 'loading' : s))
                }
                onPause={() =>
                    setState((s) =>
                        s === 'playing' || s === 'loading' ? 'paused' : s,
                    )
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
                <TrackInfo title={title} artist={artist} />
                <span
                    role="status"
                    className="block text-muted-foreground text-xs"
                >
                    {(state === 'error' || state === 'blocked') &&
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
