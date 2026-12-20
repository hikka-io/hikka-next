import {
    type CSSProperties,
    type ReactNode,
    useMemo,
    useRef,
    useState,
} from 'react';

import { getDeclensionWord, getReviewTotal, type Verdict } from '@hikka/core';

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { ReviewStatsCard } from '@/features/comments';

import {
    ChapterHead,
    Dot,
    moveAlongRow,
    Poster,
    Score,
    TitleLink,
} from './elements';
import {
    clamp,
    day,
    gap,
    quantity,
    scoreDifference,
    scoreLabel,
    scoreSeries,
    scoreSource,
    signed,
    titles,
    uk,
} from './format';
import { useCellHint } from './hints';
import type { Point, Recap } from './types';
import { useProgress } from './use-progress';
import { useRecapName } from './use-recap-name';

function ScoreSummary({
    point,
    index,
    label,
}: {
    point: Point;
    index: number;
    label?: string;
}) {
    return (
        <div className="score-caption">
            {point.title && <Poster item={point.title} />}
            <div className="min-w-0">
                {label && (
                    <p className="text-muted-foreground text-xs">{label}</p>
                )}
                <p className="line-clamp-2 font-medium text-foreground text-sm">
                    {point.title ? (
                        <TitleLink item={point.title} />
                    ) : (
                        `№ ${index + 1}`
                    )}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground text-xs tabular-nums">
                    {point.completed_at && (
                        <>
                            {day(point.completed_at)} <Dot />
                        </>
                    )}
                    <span className="inline-flex text-foreground">
                        <Score value={point.user} />
                    </span>
                    {point.community != null && (
                        <>
                            <Dot />
                            <Score
                                label={scoreSource(point)}
                                value={point.community}
                                mutedStar
                            />
                            <span
                                className={
                                    gap(point) < 0
                                        ? 'text-destructive-foreground'
                                        : 'text-success-foreground'
                                }
                            >
                                {signed(gap(point))}
                            </span>
                        </>
                    )}
                </p>
            </div>
        </div>
    );
}

function ScoreChart({
    points,
    progress,
}: {
    points: Point[];
    progress: number;
}) {
    const name = useRecapName();
    const [hover, select] = useState<number>();
    const clicked = useRef(false);
    function resetSelection() {
        clicked.current = false;
        select(undefined);
    }
    const { sorted, low, offset } = useMemo(
        () => scoreSeries(points),
        [points],
    );
    const position = progress * sorted.length;
    const current =
        hover ?? clamp(Math.ceil(position) - 1, 0, sorted.length - 1);
    const buttons = useMemo(
        () =>
            sorted.map((p, i) => {
                const delta = gap(p);
                return (
                    <button
                        type="button"
                        key={p.title ? p.title.content_type + p.title.slug : i}
                        tabIndex={i === 0 ? 0 : -1}
                        onKeyDown={moveAlongRow}
                        aria-label={scoreLabel(p, i, name)}
                        onPointerMove={(e) => {
                            // A click keeps the link stable while crossing other bars.
                            if (e.pointerType === 'mouse' && !clicked.current)
                                select(i);
                        }}
                        onFocus={() => select(i)}
                        onClick={() => {
                            clicked.current = true;
                            select(i);
                        }}
                        style={
                            {
                                '--i': i,
                                '--from': `${100 * offset(p.community)}%`,
                                '--travel': `${100 * (offset(p.user) - offset(p.community))}%`,
                                '--tone':
                                    delta > 0
                                        ? 'var(--mint)'
                                        : delta < 0
                                          ? 'var(--rose)'
                                          : 'var(--mut)',
                            } as CSSProperties
                        }
                    >
                        <span />
                        <i />
                        <b />
                    </button>
                );
            }),
        [sorted, offset, name],
    );
    if (!sorted.length) return null;
    return (
        <figure
            data-inline=""
            onPointerLeave={(event) => {
                if (event.pointerType === 'mouse') resetSelection();
            }}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                    resetSelection();
            }}
        >
            <div
                className="score-chart"
                style={
                    {
                        '--position': position,
                        '--active': current,
                        '--count': sorted.length,
                    } as CSSProperties
                }
            >
                {Array.from({ length: 11 - low }, (_, i) => low + i).map(
                    (score) => (
                        <div
                            className="guide"
                            key={score}
                            style={{ top: `${100 * offset(score)}%` }}
                        >
                            {score}
                        </div>
                    ),
                )}
                {buttons}
            </div>
            <figcaption>
                <ScoreSummary point={sorted[current]} index={current} />
            </figcaption>
        </figure>
    );
}

// Moving between averages should only update the popup, even with hundreds of rows.
function ScoreTable({ children }: { children: ReactNode }) {
    const hint = useCellHint();
    return (
        <>
            <Table className="table-fixed tabular-nums" {...hint.events}>
                {children}
            </Table>
            {hint.tooltip}
        </>
    );
}

function AllScores({ points }: { points: Point[] }) {
    const [open, setOpen] = useState(false);
    return (
        <details
            className="cr-all"
            onToggle={(event) => setOpen(event.currentTarget.open)}
        >
            <summary>
                <span className="inline-flex items-center gap-2">
                    Усі оцінки <Dot /> {uk(points.length)}
                </span>
            </summary>
            {open && (
                <>
                    {points.some((point) => point.community == null) && (
                        <p className="mb-2 text-muted-foreground text-sm">
                            Тайтли без середньої оцінки позначено рискою. Їх не
                            враховано на графіку.
                        </p>
                    )}
                    <ScoreTable>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Тайтл</TableHead>
                                <TableHead className="w-14 text-right sm:w-28">
                                    Оцінка
                                </TableHead>
                                <TableHead className="w-16 text-right sm:w-28">
                                    Середня
                                </TableHead>
                                <TableHead className="w-16 text-right sm:w-28">
                                    Різниця
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {points.map((p, index) => (
                                <TableRow
                                    key={
                                        p.title
                                            ? p.title.content_type +
                                              p.title.slug
                                            : index
                                    }
                                >
                                    <TableCell>
                                        <span className="line-clamp-3 sm:line-clamp-2">
                                            {p.title ? (
                                                <TitleLink item={p.title} />
                                            ) : (
                                                `№ ${index + 1}`
                                            )}
                                        </span>
                                        {p.completed_at && (
                                            <span className="text-muted-foreground text-xs">
                                                {day(p.completed_at)}
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Score value={p.user} />
                                    </TableCell>
                                    <TableCell
                                        className="text-right text-muted-foreground"
                                        aria-label={
                                            p.community != null
                                                ? `${scoreSource(p)} ${uk(p.community)}`
                                                : undefined
                                        }
                                    >
                                        {p.community != null ? (
                                            <span data-hint={scoreSource(p)}>
                                                <Score
                                                    value={p.community}
                                                    mutedStar
                                                />
                                            </span>
                                        ) : (
                                            '—'
                                        )}
                                    </TableCell>
                                    <TableCell
                                        className={
                                            gap(p) < 0
                                                ? 'text-right text-destructive-foreground'
                                                : gap(p) > 0
                                                  ? 'text-right text-success-foreground'
                                                  : 'text-right text-muted-foreground'
                                        }
                                    >
                                        {p.community != null
                                            ? signed(gap(p))
                                            : '—'}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </ScoreTable>
                </>
            )}
        </details>
    );
}

export function Scores({
    scores,
    reviews,
}: {
    scores: Recap['scores'];
    reviews: Recap['reviews'];
}) {
    const { ref, progress } = useProgress();
    const [verdict, setVerdict] = useState<Verdict | null>(null);
    const points = scores?.points ?? [],
        changes = scores?.changed ?? [];
    const up =
        scores?.changed_up ??
        (scores?.changed_count === changes.length
            ? changes.filter((c) => c.new > c.old).length
            : null);
    const reviewCount = getReviewTotal(reviews);
    return (
        <div className="ch cr">
            <section className="comparison" ref={ref}>
                <div className="stage comparison-stage">
                    <div className="w">
                        <ChapterHead
                            label="Оцінки"
                            description={
                                scores?.mean_gap != null && (
                                    <>
                                        <b>
                                            {scoreDifference(scores.mean_gap)}
                                        </b>{' '}
                                        Кольорові точки показують оцінки в
                                        списку. Порожні позначають середні
                                        оцінки на Hikka. Якщо тайтл має менш як
                                        50 оцінок на Hikka, беремо середню з
                                        MAL.
                                    </>
                                )
                            }
                        >
                            {scores?.compared
                                ? `${uk(scores.below ?? 0)} із ${quantity(scores.compared, 'оцінки', 'оцінок', 'оцінок')} ${getDeclensionWord(scores.below ?? 0, ['нижча', 'нижчі', 'нижчі'])} за середню`
                                : 'Оцінки й відгуки'}
                        </ChapterHead>
                        {!!scores?.compared && (
                            <ScoreChart
                                points={points}
                                progress={clamp((progress - 0.04) / 0.8)}
                            />
                        )}
                    </div>
                </div>
            </section>
            <div className="w">
                {scores?.strictest?.length || scores?.generous?.length ? (
                    <div className="score-highlights">
                        {scores.strictest?.[0] && (
                            <ScoreSummary
                                label="Найсуворіша оцінка порівняно із середньою"
                                point={scores.strictest[0]}
                                index={0}
                            />
                        )}
                        {scores.generous?.[0] && (
                            <ScoreSummary
                                label="Найщедріша оцінка порівняно із середньою"
                                point={scores.generous[0]}
                                index={0}
                            />
                        )}
                    </div>
                ) : null}
                {!!points.length && <AllScores points={points} />}
                {(reviewCount >= 2 || changes.length >= 2) && (
                    <div className="rv2">
                        {reviews && reviewCount >= 2 && (
                            <article className="rvw">
                                <h3 className="sv-h">Рекомендації</h3>
                                <p className="big-n">
                                    <b>
                                        {quantity(
                                            reviewCount,
                                            'відгук',
                                            'відгуки',
                                            'відгуків',
                                        )}
                                    </b>
                                </p>
                                <div data-scrub="" className="reveal-row mt-4">
                                    <ReviewStatsCard
                                        singleAuthor
                                        stats={reviews}
                                        value={verdict}
                                        onChange={setVerdict}
                                    />
                                </div>
                                {reviews.odd && (
                                    <div className="odd">
                                        <Poster item={reviews.odd.title} />
                                        <div>
                                            <b>
                                                <TitleLink
                                                    item={reviews.odd.title}
                                                />
                                            </b>
                                            <p>
                                                У відгуку стоїть позначка
                                                «Рекомендую», хоча оцінка за рік
                                                знизилася з {reviews.odd.was} до{' '}
                                                {reviews.odd.score}.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </article>
                        )}
                        {changes.length >= 2 && (
                            <article className="rr">
                                <h3 className="sv-h">Зміни оцінок</h3>
                                <p className="big-n">
                                    <b>
                                        {titles(
                                            scores?.changed_count ??
                                                changes.length,
                                        )}
                                    </b>
                                </p>
                                {up != null && (
                                    <p className="lead">
                                        Підвищено{' '}
                                        {quantity(
                                            up,
                                            'оцінку',
                                            'оцінки',
                                            'оцінок',
                                        )}
                                        , знижено{' '}
                                        {uk(
                                            scores?.changed_down ??
                                                changes.length - up,
                                        )}
                                        .
                                        {scores?.changed_count &&
                                        scores.changed_count > changes.length
                                            ? ` Показано ${changes.length} найбільших змін.`
                                            : ''}
                                    </p>
                                )}
                                <ol className="rr-l">
                                    {changes.map((c) => (
                                        <li
                                            key={
                                                c.title.content_type +
                                                c.title.slug
                                            }
                                            data-scrub=""
                                            style={
                                                {
                                                    '--c':
                                                        c.new > c.old
                                                            ? 'var(--mint)'
                                                            : 'var(--rose)',
                                                } as CSSProperties
                                            }
                                        >
                                            <span className="t">
                                                <TitleLink item={c.title} />
                                            </span>
                                            <div
                                                className="rr-tr"
                                                style={
                                                    {
                                                        '--a': c.old * 10,
                                                        '--b': c.new * 10,
                                                    } as CSSProperties
                                                }
                                            >
                                                <i className="g" />
                                                <i className="a" />
                                                <i className="b" />
                                            </div>
                                            <em>
                                                {c.old} → {c.new}
                                            </em>
                                        </li>
                                    ))}
                                </ol>
                            </article>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
