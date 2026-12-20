import {
    type CSSProperties,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import { ExternalLink, Info } from 'lucide-react';

import HikkaLogoGradient from '@/components/icons/custom/HikkaLogoGradient';
import MaterialSymbolsLibraryMusicRounded from '@/components/icons/material-symbols/MaterialSymbolsLibraryMusicRounded';
import { Button } from '@/components/ui/button';

import { Dot, Folio, moveAlongRow, Poster, Score, TitleLink } from './elements';
import {
    clamp,
    day,
    quantity,
    scoreLabel,
    scoreSource,
    scoreTitle,
} from './format';
import { RecapHint } from './hints';
import type { Point, Recap } from './types';
import { useProgress } from './use-progress';
import { useRecapName } from './use-recap-name';

type WinnerData = NonNullable<Recap['title_of_year']>;

function WinnerCriteria() {
    return (
        <RecapHint
            aria-label="Як обираємо тайтл року"
            render={
                <Button
                    variant="ghost"
                    size="icon-sm"
                    className="-mb-1.5 pointer-coarse:size-9 text-muted-foreground hover:text-foreground"
                />
            }
            description="Серед завершених у 2026 році тайтлів обираємо той, що має найвищу оцінку в списку. Для перемоги потрібно щонайменше 7 із 10."
            detail="За однакових оцінок перемагає тайтл із найбільшою різницею між оцінкою в списку та середньою. Якщо середньої немає, різниця дорівнює нулю. Якщо й різниця однакова, обираємо тайтл, завершений раніше."
        >
            <Info aria-hidden />
        </RecapHint>
    );
}

// Recalculate only when the score grid or the poster changes size. The path
// is in stage pixels so its ends also line up in the stacked phone layout.
function WinnerThread({ progress }: { progress: number }) {
    const path = useRef<SVGPathElement>(null);
    useEffect(() => {
        const host = path.current?.ownerSVGElement;
        const parent = host?.parentElement;
        const score = parent?.querySelector('.winner');
        const poster = parent?.querySelector('.x-po');
        const tape = parent?.querySelector('.tape');
        if (!score || !poster || !host || !parent || !tape) return;
        const resize = new ResizeObserver(() => {
            const box = host.getBoundingClientRect();
            const a = score.getBoundingClientRect(),
                b = poster.getBoundingClientRect();
            const grid = tape.getBoundingClientRect();
            const stacked = b.top >= grid.bottom && b.left < grid.right;
            const x = a.left + a.width / 2 - box.left;
            const endX =
                (stacked ? b.left + b.width / 2 : b.left - 6) - box.left;
            const endY =
                (stacked ? b.top - 6 : b.top + b.height * 0.45) - box.top;
            // Start in the gap next to the winning score. Keep the long
            // stretch between rows so the thread never strikes out a score.
            let d: string;
            if (stacked) {
                const gap = a.bottom - box.top;
                const bottom = grid.bottom - box.top + 4;
                const guide = a.left + a.width - box.left;
                const mid = (bottom + endY) / 2;
                d =
                    gap >= bottom - 5
                        ? `M${x} ${gap} C${x} ${mid} ${endX} ${mid} ${endX} ${endY}`
                        : `M${x} ${gap - 2} Q${x} ${gap} ${guide - 4} ${gap} Q${guide} ${gap} ${guide} ${gap + 4} V${bottom} C${guide} ${mid} ${endX} ${mid} ${endX} ${endY}`;
            } else {
                const firstRow = a.top <= grid.top + 1;
                const gap = a.top - box.top - (firstRow ? 12 : 0);
                const exit = grid.right - box.left + 10;
                const mid = (exit + endX) / 2;
                const start = firstRow
                    ? `M${x} ${gap + 10} Q${x} ${gap} ${x + 16} ${gap}`
                    : `M${x} ${gap}`;
                d = `${start} H${exit} C${mid} ${gap} ${mid} ${endY} ${endX} ${endY}`;
            }
            path.current?.setAttribute('d', d);
        });
        for (const el of [parent, score, poster, tape]) resize.observe(el);
        return () => resize.disconnect();
    }, []);
    return (
        <svg className="winner-thread" aria-hidden>
            <defs>
                <linearGradient
                    id="recap-thread"
                    gradientUnits="userSpaceOnUse"
                    x1="0%"
                    x2="95%"
                >
                    <stop offset="0%" stopColor="var(--pink)" />
                    <stop offset="65%" stopColor="var(--v1)" />
                    <stop offset="100%" stopColor="var(--blue)" />
                </linearGradient>
                <path ref={path} id="recap-path" pathLength="1" fill="none" />
                <mask
                    id="recap-stitches"
                    maskUnits="userSpaceOnUse"
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                >
                    <use
                        href="#recap-path"
                        stroke="white"
                        strokeWidth="5"
                        strokeDasharray="1"
                        strokeDashoffset={1 - progress}
                        fill="none"
                    />
                </mask>
            </defs>
            <use
                href="#recap-path"
                stroke="url(#recap-thread)"
                strokeWidth="2"
                strokeDasharray=".014 .014"
                strokeDashoffset="0"
                strokeLinecap="round"
                mask="url(#recap-stitches)"
            />
        </svg>
    );
}

function Opening({ opening }: { opening: NonNullable<WinnerData['opening']> }) {
    const { spotify, title } = opening;
    if (!title?.trim()) return null;
    // The aggregator can truncate artist names to the first word.
    const direct = spotify && /^https:\/\/open\.spotify\.com\//.test(spotify);
    const music = direct
        ? spotify
        : 'https://music.youtube.com/search?q=' +
          encodeURIComponent(title.trim());
    return (
        <a
            className="op"
            href={music}
            aria-label={
                direct
                    ? `Відкрити опенінґ «${title}» у Spotify`
                    : `Знайти опенінґ «${title}» у YouTube Music`
            }
            target="_blank"
            rel="noopener noreferrer"
        >
            <span className="op-b">
                <MaterialSymbolsLibraryMusicRounded aria-hidden />
            </span>
            <span>
                <b>{title}</b>
                <small className="flex flex-wrap items-center gap-x-2">
                    Опенінґ <Dot /> {direct ? 'Spotify' : 'YouTube Music'}
                </small>
            </span>
            <ExternalLink
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden
            />
        </a>
    );
}

export default function Winner({
    winner,
    points,
}: {
    winner: WinnerData;
    points: Point[];
}) {
    const { ref, progress } = useProgress();
    const name = useRecapName();
    const [hover, setHover] = useState<number>();
    const selected = hover != null ? points[hover] : undefined;
    const { title, opening } = winner;
    const picked = points.findIndex(
        (p) =>
            p.title?.slug === title.slug &&
            p.title.content_type === title.content_type,
    );
    const buttons = useMemo(
        () =>
            points.map((p, i) => (
                <button
                    type="button"
                    key={p.title ? p.title.content_type + p.title.slug : i}
                    tabIndex={i === 0 ? 0 : -1}
                    onKeyDown={moveAlongRow}
                    onPointerMove={(event) => {
                        if (event.pointerType === 'mouse') setHover(i);
                    }}
                    onPointerLeave={() => setHover(undefined)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(undefined)}
                    onClick={() => setHover(i)}
                    aria-label={scoreLabel(p, i, name)}
                    style={{ '--index': i } as CSSProperties}
                    className={i === picked ? 'winner' : undefined}
                >
                    {p.user === 10 ? (
                        <HikkaLogoGradient aria-hidden />
                    ) : (
                        <span>{p.user}</span>
                    )}
                </button>
            )),
        [points, name, picked],
    );
    const thread = clamp((progress - 0.48) / 0.23);
    const reveal = clamp((progress - 0.67) / 0.17);
    const position = clamp((progress - 0.02) / 0.45) * points.length;
    return (
        <section ref={ref} className="x">
            <div className="stage x-stage">
                <div className="w">
                    <div className="x-head">
                        <div className="flex items-end gap-1">
                            <Folio>Тайтл року</Folio>
                            <WinnerCriteria />
                        </div>
                        <h2 className="h flex flex-wrap items-center gap-x-3 gap-y-1">
                            {points.length
                                ? quantity(
                                      points.length,
                                      'оцінка',
                                      'оцінки',
                                      'оцінок',
                                  )
                                : 'Оцінки за рік'}
                            {winner.tens ? (
                                <>
                                    {' '}
                                    <Dot />{' '}
                                    {quantity(
                                        winner.tens,
                                        'десятка',
                                        'десятки',
                                        'десяток',
                                    )}
                                </>
                            ) : (
                                <>
                                    <Dot />
                                    Максимум {winner.score}/10
                                </>
                            )}
                        </h2>
                    </div>
                    {picked >= 0 && <WinnerThread progress={thread} />}
                    <div className="tape-w" data-inline="">
                        <div
                            className="tape"
                            style={
                                {
                                    '--length': points.length,
                                    '--position': position,
                                    '--pull': picked < 0 ? 0 : thread,
                                } as CSSProperties
                            }
                        >
                            {buttons}
                        </div>
                        <p className="score-caption">
                            {selected && hover != null ? (
                                <span className="min-w-0">
                                    <span className="block truncate">
                                        {scoreTitle(selected, hover, name)}
                                    </span>
                                    <span className="flex items-center gap-2">
                                        <Score
                                            label="Оцінка"
                                            value={selected.user}
                                            mutedStar
                                        />
                                        {selected.community != null && (
                                            <>
                                                <Dot />
                                                <Score
                                                    label={scoreSource(
                                                        selected,
                                                    )}
                                                    value={selected.community}
                                                    mutedStar
                                                />
                                            </>
                                        )}
                                    </span>
                                </span>
                            ) : (
                                points.length > 0 && (
                                    <span>
                                        Оцінки в порядку завершення.
                                        {winner.tens > 0 &&
                                            ' Хрестик означає 10 балів.'}
                                    </span>
                                )
                            )}
                        </p>
                    </div>
                    <div
                        className="x-card"
                        style={
                            {
                                '--reveal': reveal,
                                visibility: reveal > 0 ? 'visible' : 'hidden',
                            } as CSSProperties
                        }
                    >
                        <div className="x-po">
                            <Poster item={title} imagePreset="cardLg" />
                        </div>
                        <div className="x-in">
                            <h3>
                                <TitleLink item={title} />
                            </h3>
                            <dl>
                                <div>
                                    <dt>Оцінка</dt>
                                    <dd>
                                        <Score value={winner.score} />
                                    </dd>
                                </div>
                                {winner.community != null && (
                                    <div>
                                        <dt>{scoreSource(winner)}</dt>
                                        <dd>
                                            <Score value={winner.community} />
                                        </dd>
                                    </div>
                                )}
                                <div>
                                    <dt>Завершено</dt>
                                    <dd>{day(winner.completed_at)}</dd>
                                </div>
                            </dl>
                            {opening && <Opening opening={opening} />}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
