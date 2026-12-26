import {
    type CSSProperties,
    memo,
    useLayoutEffect,
    useMemo,
    useRef,
} from 'react';

import { EPISODE_FORMS } from '@hikka/core';

import {
    Counted,
    Dot,
    Folio,
    moveAlongRow,
    Score,
    TitleLink,
    TitlePreview,
} from './elements';
import {
    clamp,
    day,
    dayOfYear,
    days,
    duration,
    monthFills,
    monthly,
    months,
    percent,
    quantity,
    sum,
    uk,
} from './format';
import { RecapHint, useCellHint } from './hints';
import type { Recap } from './types';
import { useProgress } from './use-progress';

const start = Date.UTC(2026, 0, 1) / 1000;
const dates = Array.from({ length: 365 }, (_, i) => start + i * 86400);
const labels = dates.map(day);
const changes = (count: number) => quantity(count, 'зміна', 'зміни', 'змін');
const monthNames = months.map((_, i) =>
    new Date(Date.UTC(2026, i, 1)).toLocaleDateString('uk-UA', {
        month: 'long',
        timeZone: 'UTC',
    }),
);
type Activity = NonNullable<Recap['activity']>;
const CalendarGrid = memo(function CalendarGrid({
    values,
    streak,
}: {
    values?: number[];
    streak?: Activity['streak'];
}) {
    const offset = values ? 3 : 4;
    const run = streak && streak.length > 1 ? dayOfYear(streak.start) : 0;
    return (
        <>
            {months.map((month, i) => (
                <span
                    key={month}
                    style={
                        {
                            '--column': Math.ceil(
                                ((Date.UTC(2026, i, 1) / 1000 - start) / 86400 +
                                    offset) /
                                    7,
                            ),
                        } as CSSProperties
                    }
                >
                    {month}
                </span>
            ))}
            {dates.map((date, i) => {
                const n = values?.[i] ?? 0;
                const inRun =
                    run && i + 1 >= run && i + 1 < run + (streak?.length ?? 0);
                return (
                    <i
                        key={date}
                        data-hint={
                            values
                                ? `${labels[i]}, ${changes(n)} у списках`
                                : undefined
                        }
                        className={n ? 'activity-day' : undefined}
                        data-day={n || inRun ? i : undefined}
                        data-streak={Boolean(inRun) || undefined}
                        style={
                            {
                                '--row': (i + offset) % 7,
                                '--column': Math.floor((i + offset) / 7),
                                '--intensity': Math.min(
                                    1,
                                    0.56 + 0.11 * Math.floor((n - 1) / 2),
                                ),
                            } as CSSProperties
                        }
                    >
                        {(n > 0 || (!values && i === 0)) && (
                            <span className="stitch" />
                        )}
                    </i>
                );
            })}
        </>
    );
});

export function Calendar({
    values,
    through = 365,
    streak,
    current = false,
}: {
    values?: number[];
    through?: number;
    streak?: Activity['streak'];
    current?: boolean;
}) {
    const cell = Math.max(0, Math.ceil(through) - 1) + 3;
    const calendar = useRef<HTMLElement>(null);
    const hint = useCellHint();
    // A changing inherited variable would restyle every day and both strokes
    // on each frame. Only write the cells the cursor has actually crossed.
    useLayoutEffect(() => {
        if (!values || !calendar.current) return;
        for (const day of calendar.current.querySelectorAll<HTMLElement>(
            '[data-day]',
        )) {
            const next = String(clamp(through - Number(day.dataset.day)));
            if (day.style.getPropertyValue('--shown') !== next) {
                day.style.setProperty('--shown', next);
            }
        }
    }, [through, values]);
    return (
        <figure
            ref={calendar}
            {...(values && hint.events)}
            role="img"
            aria-label={
                values
                    ? `Календар активності, ${quantity(values.filter(Boolean).length, 'активний день', 'активні дні', 'активних днів')}`
                    : 'Календар 2027 року'
            }
            className="calendar"
            data-inline={values ? '' : undefined}
            data-scrub={values ? undefined : ''}
        >
            <CalendarGrid values={values} streak={streak} />
            {values && hint.tooltip}
            {current && (
                <i
                    className="cursor-day"
                    style={
                        {
                            '--row': cell % 7,
                            '--column': Math.floor(cell / 7),
                        } as CSSProperties
                    }
                />
            )}
        </figure>
    );
}

export function Year({
    activity,
    updated,
}: {
    activity: Activity;
    updated: number;
}) {
    const { ref, progress } = useProgress();
    const {
        days: values = [],
        notes,
        streak,
        active_days: total = 0,
    } = activity;
    const end = dayOfYear(updated);
    const position = clamp((progress - 0.025) / 0.755) * end;
    const through = Math.max(1, Math.ceil(position));
    const count = values.slice(0, through).filter(Boolean).length;
    const highlights = useMemo(
        () =>
            [notes?.first, notes?.first_reading, notes?.last]
                .flatMap((note) =>
                    note ? [{ note, day: dayOfYear(note.completed_at) }] : [],
                )
                .sort((a, b) => a.day - b.day),
        [notes],
    );
    const highlight = highlights.filter((row) => row.day <= through).at(-1);
    const note =
        highlight && through - highlight.day <= 55 ? highlight.note : undefined;
    const done = progress >= 0.84;
    const peak = useMemo(
        () =>
            monthNames
                .map((month, m) => ({
                    month,
                    count: values
                        .slice(
                            (Date.UTC(2026, m, 1) / 1000 - start) / 86400,
                            (Date.UTC(2026, m + 1, 1) / 1000 - start) / 86400,
                        )
                        .filter(Boolean).length,
                }))
                .reduce((a, b) => (a.count >= b.count ? a : b)),
        [values],
    );
    const summary = (
        <>
            <h3 className="inline-flex flex-wrap items-center gap-3">
                {days(total)} із {end}
                <Dot />
                {Math.round((total / end) * 100)}%
            </h3>
            <p>
                Хрестик позначає день зі змінами у списках.{' '}
                {streak && streak.length > 1 && 'Найдовшу серію обведено.'}
            </p>
            <p>
                Найактивнішим був {peak.month} ({days(peak.count)}).
            </p>
            {streak && streak.length > 1 && (
                <p>
                    Найдовша серія тривала {days(streak.length)} (
                    {day(streak.start)} – {day(streak.end)}).
                </p>
            )}
        </>
    );
    return (
        <section className="yr" ref={ref}>
            <div className="stage yr-stage">
                <div className="w yr-in">
                    <div className="yr-head">
                        <div>
                            <Folio>Полотно року</Folio>
                            <h2 className="yr-date n">
                                <Counted result={labels[end - 1]}>
                                    {labels[through - 1]}
                                </Counted>
                            </h2>
                        </div>
                        <p className="yr-cnt n">
                            Активних днів
                            <b>
                                <Counted result={total}>{count}</Counted>
                            </b>
                        </p>
                    </div>
                    <Calendar
                        values={values}
                        through={position}
                        current={!done}
                        streak={streak}
                    />
                    <div className="yr-notes">
                        {!done && <div className="sr-only">{summary}</div>}
                        <article
                            className="note"
                            key={
                                done
                                    ? 'total'
                                    : (note?.completed_at ??
                                      (count ? 'active' : 'start'))
                            }
                        >
                            {done ? (
                                summary
                            ) : note ? (
                                <TitlePreview
                                    item={note.title}
                                    label={
                                        note === notes?.first
                                            ? 'Перший завершений тайтл'
                                            : note === notes?.first_reading
                                              ? 'Перший прочитаний тайтл'
                                              : 'Останній завершений тайтл'
                                    }
                                >
                                    {day(note.completed_at)}
                                    {note.score ? (
                                        <>
                                            <Dot />
                                            <Score value={note.score} />
                                        </>
                                    ) : null}
                                </TitlePreview>
                            ) : (
                                <h3>
                                    <Counted
                                        result={`${days(total)} зі змінами у списках`}
                                    >
                                        {count
                                            ? `${days(count)} зі змінами у списках`
                                            : 'Перший хрестик з’явиться після оновлення списку'}
                                    </Counted>
                                </h3>
                            )}
                        </article>
                    </div>
                </div>
            </div>
        </section>
    );
}

export function Bars({
    values,
    progress,
    reading,
}: {
    values: number[];
    progress?: number;
    reading?: number[];
}) {
    const high = Math.max(...values.map(Math.abs), 1);
    const fills = progress == null ? null : monthFills(values, progress);
    const showHours = fills && sum(values) >= 60;
    return (
        <div className="mo-in" data-scrub={fills ? undefined : ''}>
            <div className="mo-b">
                {months.map((month, i) => {
                    const value = values[i],
                        read = reading?.[i] ?? 0;
                    const label = [
                        monthNames[i],
                        fills ? duration(value) : uk(value),
                        read ? `з них ${duration(read)} на читання` : '',
                    ]
                        .filter(Boolean)
                        .join(', ');
                    return (
                        <RecapHint
                            key={month}
                            description={label}
                            tabIndex={i === 0 ? 0 : -1}
                            onKeyDown={moveAlongRow}
                            style={
                                {
                                    '--fill': fills?.[i],
                                    '--size': `${(100 * Math.abs(value)) / high}%`,
                                    '--tone':
                                        value < 0
                                            ? 'var(--rose)'
                                            : value === high
                                              ? 'var(--pink)'
                                              : 'color-mix(in oklab,var(--pink) 65%,var(--bg))',
                                } as CSSProperties
                            }
                        >
                            <span className="month-bar">
                                {read > 0 && value > 0 && (
                                    <i
                                        style={{
                                            height: `${(100 * read) / value}%`,
                                        }}
                                    />
                                )}
                            </span>
                        </RecapHint>
                    );
                })}
            </div>
            <div className="mo-ax">
                {months.map((month, i) => (
                    <span key={month}>
                        {month}
                        <b>
                            {showHours
                                ? values[i] > 0 && values[i] < 60
                                    ? '<1'
                                    : Math.round(values[i] / 60)
                                : values[i]}
                        </b>
                    </span>
                ))}
            </div>
        </div>
    );
}

function Total({ value, fraction }: { value: number; fraction: number }) {
    return (
        <Counted result={uk(Math.round(value))}>
            {uk(Math.round(value * fraction))}
        </Counted>
    );
}

function clockLabel(minutes: number) {
    const clock = new Date((start + Math.floor(minutes) * 60) * 1000);
    const date = clock.toLocaleDateString('uk-UA', {
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
    });
    return `${date}, ${clock.toISOString().slice(11, 16)}`;
}

export function Hours({ data }: { data: Recap }) {
    const { ref, progress } = useProgress();
    const values = monthly(data),
        total = sum(values);
    const minutesOnly = total < 60;
    const unit = minutesOnly ? 'Хвилини' : 'Години';
    const fraction = clamp((progress - 0.04) / 0.8);
    const reading = data.time?.anime_by_month
        ? values.map((v, i) => v - (data.time?.anime_by_month?.[i] ?? 0))
        : values;
    const hasReading = reading.some(Boolean);
    const longest = data.most_watched;
    return (
        <section ref={ref} className={fraction === 1 ? 'hrs done' : 'hrs'}>
            <div className="stage hrs-stage">
                <div className="w">
                    <Folio>{unit}</Folio>
                    <p className="hr-q">
                        Якщо з опівночі 1 січня{' '}
                        {hasReading
                            ? data.time?.episodes
                                ? 'дивитися й читати без перерви, закінчимо'
                                : 'читати без перерви, дістанемося останньої сторінки'
                            : 'дивитися аніме без перерви, останній епізод закінчиться'}
                    </p>
                    <h2 className="hr-clock n">
                        <Counted result={clockLabel(total)}>
                            {clockLabel(total * fraction)}
                        </Counted>
                    </h2>
                    <figure className="mo" data-inline="">
                        <figcaption className="cap">
                            {unit} за місяцями
                            {hasReading && (
                                <span className="inline-flex items-center gap-2">
                                    <Dot />
                                    <span className="size-2 rounded-xs bg-info-foreground" />
                                    Орієнтовний час читання
                                </span>
                            )}
                        </figcaption>
                        <Bars
                            values={values}
                            progress={fraction}
                            reading={reading}
                        />
                    </figure>
                    <ul className="led">
                        <li>
                            <span>{minutesOnly ? 'Хвилин' : 'Годин'}</span>
                            <b className="n">
                                <Total
                                    value={total / (minutesOnly ? 1 : 60)}
                                    fraction={fraction}
                                />
                            </b>
                        </li>
                        {!!data.time?.episodes && (
                            <li>
                                <span>Епізодів</span>
                                <b className="n">
                                    <Total
                                        value={data.time.episodes}
                                        fraction={fraction}
                                    />
                                </b>
                            </li>
                        )}
                        {!!data.chapters_total && (
                            <li>
                                <span>Розділів</span>
                                <b className="n">
                                    <Total
                                        value={data.chapters_total}
                                        fraction={fraction}
                                    />
                                </b>
                            </li>
                        )}
                        {longest && (
                            <li>
                                <span>Найдовше дивилися</span>
                                <b>
                                    <TitleLink item={longest.title} />
                                </b>
                                <i>
                                    {quantity(
                                        longest.episodes,
                                        ...EPISODE_FORMS,
                                    )}
                                    {longest.minutes
                                        ? `, ${duration(longest.minutes)}`
                                        : null}
                                </i>
                            </li>
                        )}
                    </ul>
                </div>
            </div>
        </section>
    );
}

const weekdays = [
    'понеділок',
    'вівторок',
    'середа',
    'четвер',
    'п’ятниця',
    'субота',
    'неділя',
];
const busiestDay = (counts: number[]) =>
    weekdays[counts.indexOf(Math.max(...counts))];
const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

// Only the seven stitches under the moving hand need a new draw.
const RAY_LENGTH = 9;
const rayLength = (count: number, max: number) =>
    count && Math.max(1, Math.round((count / max) * RAY_LENGTH));

const RhythmHour = memo(function RhythmHour({
    hour,
    length,
    peak,
    hint,
    progress,
}: {
    hour: number;
    length: number;
    peak: boolean;
    hint: string;
    progress: number;
}) {
    const angle = hour * 15 + 7.5;
    return (
        <>
            {hour % 3 === 0 && (
                <text
                    transform={`rotate(${hour * 15}) translate(0 -143) rotate(${-hour * 15})`}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="8"
                    fill="var(--mut)"
                >
                    {hourLabel(hour)}
                </text>
            )}
            <g
                className="ray"
                data-hint={hint}
                data-peak={peak || undefined}
                transform={`rotate(${angle})`}
            >
                {Array.from({ length: RAY_LENGTH }, (_, i) => {
                    const amount = clamp(progress * length - i);
                    const radius = 44 + 8.6 * i;
                    return (
                        <g
                            // biome-ignore lint/suspicious/noArrayIndexKey: a cross is its place in the ray
                            key={i}
                            transform={`translate(0 ${-radius}) rotate(${-angle})`}
                        >
                            <circle r={radius * 0.13} fill="transparent" />
                            {amount ? (
                                <g
                                    strokeWidth="1.6"
                                    strokeLinecap="round"
                                    stroke="var(--pink)"
                                >
                                    <path
                                        d="M-2.7 2.7L2.7 -2.7"
                                        opacity=".62"
                                        pathLength="1"
                                        strokeDasharray="1"
                                        strokeDashoffset={clamp(1 - amount * 2)}
                                    />
                                    {amount > 0.5 && (
                                        <path
                                            d="M-2.7 -2.7L2.7 2.7"
                                            pathLength="1"
                                            strokeDasharray="1"
                                            strokeDashoffset={clamp(
                                                2 - amount * 2,
                                            )}
                                        />
                                    )}
                                </g>
                            ) : (
                                <circle r="1" fill="var(--line2)" />
                            )}
                        </g>
                    );
                })}
            </g>
        </>
    );
});

export function Rhythm({
    heatmap,
    night,
}: {
    heatmap: number[][];
    night: number;
}) {
    const { ref, progress } = useProgress();
    const hint = useCellHint();
    const totals = heatmap.map(sum),
        byHour = heatmap[0].map((_, i) => sum(heatmap.map((row) => row[i])));
    const max = Math.max(...byHour),
        peak = byHour.indexOf(max);
    function share(hour: number) {
        const value = byHour[hour] / (sum(totals) || 1);
        return value > 0 && value < 0.01
            ? '<1%'
            : percent(Math.round(value * 100) / 100);
    }
    const sweep = clamp((progress - 0.05) / 0.8);
    const hour = sweep === 1 ? peak : Math.floor(sweep * 24);
    return (
        <section ref={ref} className={sweep === 1 ? 'rt done' : 'rt'}>
            <div className="stage rt-stage">
                <div className="w rt-in">
                    <div className="rt-t">
                        <Folio>Ритм</Folio>
                        <h2 className="h">Ритм оновлень</h2>
                        <p className="lead">
                            На ніч, з 22:00 до 04:00 за Києвом, припадає{' '}
                            <b>{percent(night)}</b> змін у списках.
                        </p>
                        <ul className="rt-l">
                            <li>
                                <span>Пік активності</span>
                                <b>
                                    {hourLabel(peak)}, {share(peak)}
                                </b>
                            </li>
                            <li>
                                <span>Найменше змін</span>
                                <b>
                                    {hourLabel(
                                        byHour.indexOf(Math.min(...byHour)),
                                    )}
                                </b>
                            </li>
                            <li>
                                <span>Найактивніший день</span>
                                <b>{busiestDay(totals)}</b>
                            </li>
                        </ul>
                        <p className="how">
                            Промені показують години доби. Що більше хрестиків,
                            то більше змін за цю годину.
                        </p>
                    </div>
                    <figure className="rt-f" data-inline="">
                        <svg
                            {...hint.events}
                            viewBox="-155 -155 310 310"
                            role="img"
                            aria-label="Зміни у списках за годинами доби"
                        >
                            <g
                                fill="none"
                                strokeWidth="2"
                                strokeLinecap="round"
                            >
                                <circle
                                    r="123"
                                    stroke="var(--line2)"
                                    pathLength="24"
                                    strokeDasharray="6 18"
                                    transform="rotate(-120)"
                                />
                                <circle
                                    r="123"
                                    stroke="var(--v1)"
                                    pathLength="24"
                                    strokeDasharray={`${Math.min(sweep * 24, 4)} 24`}
                                    transform="rotate(-90)"
                                />
                                {sweep > 22 / 24 && (
                                    <circle
                                        r="123"
                                        stroke="var(--v1)"
                                        pathLength="24"
                                        strokeDasharray={`${sweep * 24 - 22} 24`}
                                        transform="rotate(-120)"
                                    />
                                )}
                            </g>
                            {byHour.map((count, i) => (
                                <RhythmHour
                                    key={hourLabel(i)}
                                    hour={i}
                                    length={rayLength(count, max)}
                                    peak={!!count && i === peak}
                                    hint={
                                        `${hourLabel(i)}, ${changes(count)}` +
                                        (count
                                            ? `. Найактивніший день: ${busiestDay(heatmap.map((row) => row[i]))}`
                                            : '')
                                    }
                                    progress={clamp(sweep * 24 - i)}
                                />
                            ))}
                            {sweep > 0 && sweep < 1 && (
                                <g
                                    transform={`rotate(${360 * sweep})`}
                                    fill="var(--pink)"
                                >
                                    <path
                                        d="M0 -37V-119"
                                        stroke="var(--pink)"
                                    />
                                    <circle r="2.4" cy="-119" />
                                </g>
                            )}
                        </svg>
                        {hint.tooltip}
                        <div className="rt-c" aria-hidden>
                            <b>{hourLabel(hour)}</b>
                            <span>
                                {sweep === 1 && 'Пік, '}
                                {share(hour)}
                            </span>
                        </div>
                    </figure>
                </div>
            </div>
        </section>
    );
}
