import { type CSSProperties, useState } from 'react';

import { CHAPTER_FORMS, getDeclensionWord, VOLUME_FORMS } from '@hikka/core';

import { ChipTabs } from '@/components/ui/chip-tabs';
import SegmentedBar from '@/components/ui/segmented-bar';

import {
    ChapterHead,
    Dot,
    moveAlongRow,
    Poster,
    Score,
    TitleLink,
} from './elements';
import {
    completed,
    day,
    percent,
    quantity,
    releasePeriod,
    sum,
    titles,
    uk,
    yearBins,
} from './format';
import { RecapHint } from './hints';
import type { Recap } from './types';
import { useRecapName } from './use-recap-name';

const sources: Record<string, string> = {
    manga: 'Манґа',
    novel: 'Роман',
    light_novel: 'Ранобе',
    web_manga: 'Вебманґа',
    original: 'Оригінальний сценарій',
    other: 'Інше',
};

type Column = { key: string; value: number; label: string; color: string };

// The grid fits the available width even when the oldest title is decades
// away from its neighbours. Keep empty columns so time remains proportional.
function StitchChart({
    columns,
    unit,
    showRange = false,
}: {
    columns: Column[];
    unit: string;
    showRange?: boolean;
}) {
    const high = Math.max(0, ...columns.map((c) => c.value));
    if (!high) return null;
    const scale = Math.ceil(high / 18);
    const steps = Math.ceil(high / scale);
    return (
        <div className="stitch-chart" data-scrub="">
            <div
                className="stitch-columns"
                style={
                    {
                        '--steps': steps,
                        '--columns': columns.length,
                    } as CSSProperties
                }
            >
                {columns.map(({ key, value, label, color }, i) => (
                    <RecapHint
                        key={key}
                        description={label}
                        tabIndex={i ? -1 : 0}
                        onKeyDown={moveAlongRow}
                        style={{ color }}
                    >
                        <span aria-hidden>
                            {Array.from(
                                { length: Math.ceil(value / scale) },
                                (_, row) => row * scale,
                            ).map((from) => (
                                <i
                                    className="stitch"
                                    key={from}
                                    style={
                                        {
                                            '--row': from / scale,
                                        } as CSSProperties
                                    }
                                />
                            ))}
                        </span>
                    </RecapHint>
                ))}
            </div>
            <div className="how flex items-center justify-between gap-2">
                {showRange && <span>{columns[0]?.key}</span>}
                <span>
                    1 хрестик {scale === 1 ? '=' : '≈'}{' '}
                    {showRange ? titles(scale) : `${uk(scale)} ${unit}`}
                </span>
                {showRange && columns.length > 1 && (
                    <span>{columns.at(-1)?.key}</span>
                )}
            </div>
        </div>
    );
}

export function Reading({
    reading,
    chapters,
    volumes,
}: {
    reading: NonNullable<Recap['reading']>;
    chapters: number;
    volumes: number;
}) {
    const { titles: rows, count, author, crossovers } = reading;
    const total = sum(Object.values(count));
    const name = useRecapName();
    const hasChapters = rows.some((row) => row.chapters > 0);
    const hasVolumes = rows.some((row) => row.volumes > 0);
    const [unit, setUnit] = useState<'chapters' | 'volumes'>(
        hasChapters ? 'chapters' : 'volumes',
    );
    const chartRows = rows
        .filter((row) => row[unit] > 0)
        .sort((a, b) => b[unit] - a[unit]);
    const ranked = chartRows.length ? chartRows : rows;
    const shelf = chartRows.map((row) => ({
        key: row.title.content_type + row.title.slug,
        value: row[unit],
        label: [
            name(row.title),
            row.chapters ? `${uk(row.chapters)} розд.` : null,
            row.volumes ? `${uk(row.volumes)} том.` : null,
        ]
            .filter(Boolean)
            .join(', '),
        color:
            row.title.content_type === 'novel' ? 'var(--blue)' : 'var(--pink)',
    }));
    return (
        <section className="ch rd">
            <div className="w">
                <ChapterHead
                    label="Читання"
                    description={
                        chapters || volumes ? (
                            <span className="inline-flex flex-wrap items-center gap-2">
                                {!!chapters && (
                                    <b>
                                        {quantity(chapters, ...CHAPTER_FORMS)}
                                    </b>
                                )}
                                {!!volumes && !!chapters && <Dot />}
                                {!!volumes && (
                                    <b>{quantity(volumes, ...VOLUME_FORMS)}</b>
                                )}
                            </span>
                        ) : null
                    }
                >
                    {titles(total)} на книжковій полиці
                </ChapterHead>
                <div className="rd-g">
                    <figure className="rd-shelf">
                        <div className="rd-mix" data-scrub="">
                            <SegmentedBar
                                className="fill-bar"
                                segments={[
                                    {
                                        key: 'manga',
                                        count: count.manga ?? 0,
                                        className: 'bg-primary-foreground',
                                    },
                                    {
                                        key: 'novel',
                                        count: count.novel ?? 0,
                                        className: 'bg-info-foreground',
                                    },
                                ]}
                            />
                            <p>
                                {!!count.manga && (
                                    <b className="inline-flex items-center gap-2">
                                        <i
                                            className="stitch text-primary-foreground"
                                            aria-hidden
                                        />{' '}
                                        Манґа <Dot /> {uk(count.manga)}
                                    </b>
                                )}
                                {!!count.novel && (
                                    <b className="inline-flex items-center gap-2">
                                        <i
                                            className="stitch text-info-foreground"
                                            aria-hidden
                                        />{' '}
                                        Ранобе <Dot /> {uk(count.novel)}
                                    </b>
                                )}
                            </p>
                        </div>
                        {hasChapters && hasVolumes && (
                            <ChipTabs
                                options={[
                                    { label: 'Розділи', value: 'chapters' },
                                    { label: 'Томи', value: 'volumes' },
                                ]}
                                value={unit}
                                onValueChange={setUnit}
                                className="mb-4"
                            />
                        )}
                        <StitchChart
                            columns={shelf}
                            unit={unit === 'chapters' ? 'розд.' : 'том.'}
                        />
                        {!!chartRows.length && (
                            <figcaption className="how">
                                Кожен стовпчик відповідає одному тайтлу.{' '}
                                {total > chartRows.length &&
                                    `На графіку показано ${chartRows.length} із ${uk(total)} тайтлів за кількістю ${unit === 'chapters' ? 'розділів' : 'томів'}.`}
                            </figcaption>
                        )}
                    </figure>
                    <ol className="rd-top">
                        {ranked.slice(0, 5).map((row) => (
                            <li key={row.title.content_type + row.title.slug}>
                                <Poster item={row.title} />
                                <div>
                                    <b>
                                        <TitleLink item={row.title} />
                                    </b>
                                    <small>
                                        {row.title.content_type === 'manga'
                                            ? 'Манґа'
                                            : 'Ранобе'}
                                        {row.score ? (
                                            <>
                                                <Dot />
                                                <Score value={row.score} />
                                            </>
                                        ) : null}
                                    </small>
                                </div>
                                {row[unit] > 0 && (
                                    <div className="rd-n">
                                        <b>{uk(row[unit])}</b>
                                        <small>
                                            {unit === 'chapters'
                                                ? 'розд.'
                                                : 'том.'}
                                        </small>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ol>
                </div>
                <ul className="rd-x">
                    {author && (
                        <li>
                            <span className="block text-muted-foreground text-xs">
                                Автор року
                            </span>
                            <b>
                                <TitleLink
                                    item={{
                                        ...author.person,
                                        content_type: 'person',
                                    }}
                                />
                            </b>
                            <i>
                                {author.roles
                                    .map((r) =>
                                        r === 'story' ? 'сюжет' : 'малюнок',
                                    )
                                    .join(' і ')}
                                {author.title && (
                                    <>
                                        {author.roles.length > 0 && <Dot />}
                                        <TitleLink item={author.title} />
                                    </>
                                )}{' '}
                                <Dot /> {uk(author.chapters)} розд.
                            </i>
                        </li>
                    )}
                    {crossovers?.slice(0, 2).map((row) => (
                        <li key={row.anime.slug + row.source.slug}>
                            <span className="block text-muted-foreground text-xs">
                                Одна франшиза у двох форматах
                            </span>
                            <b>
                                <TitleLink item={row.anime} /> <Dot />{' '}
                                {day(row.anime_at)}
                            </b>
                            <i>
                                <TitleLink item={row.source} /> <Dot />{' '}
                                {day(row.source_at)}
                                {row.source_chapters ? (
                                    <>
                                        <Dot /> {row.source_chapters} розд.
                                    </>
                                ) : (
                                    ''
                                )}
                            </i>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

type TasteData = NonNullable<Recap['taste']>;
function ReleaseHeadline({
    period,
    total,
}: {
    period: NonNullable<ReturnType<typeof releasePeriod>>;
    total: number;
}) {
    if (period.peak && period.count < total)
        return (
            <div className="age-h age-peak">
                <b>{period.start}</b>{' '}
                <span>
                    Тоді вийшло найбільше аніме зі списку —{' '}
                    <strong>
                        {uk(period.count)} із {uk(total)}
                    </strong>
                    .
                </span>
            </div>
        );
    return (
        <div className="age-h">
            <b>
                {uk(period.count)}
                {period.count < total && <small> із {uk(total)}</small>}
            </b>{' '}
            <span>
                аніме{' '}
                {getDeclensionWord(period.count, [
                    'вийшло',
                    'вийшли',
                    'вийшли',
                ])}{' '}
                у{' '}
                {period.start === period.end
                    ? `${period.start} році`
                    : `${period.start}–${period.end} роках`}
            </span>
        </div>
    );
}

export function Taste({
    taste,
    hikka,
    completedAnime,
}: {
    taste: TasteData;
    hikka: Recap['hikka'];
    completedAnime?: number;
}) {
    const { genres, years, studios, oldest } = taste;
    const sourceRows = Object.entries(taste.sources).sort(
        (a, b) => b[1] - a[1],
    );
    const visibleGenres = genres.slice(0, 8);
    const first = visibleGenres[0];
    const compare = visibleGenres.some(
        (genre) => hikka?.genres[genre.slug] != null,
    );
    const bins = yearBins(years);
    const period = releasePeriod(bins);
    const undated = (completedAnime ?? years.length) - years.length;

    return (
        <section className="ch">
            <div className="w">
                <ChapterHead
                    label="Жанри й студії"
                    description={
                        first &&
                        (compare
                            ? 'Смужка показує частку жанру в списку, а біла риска — на Hikka.'
                            : 'Один тайтл може мати кілька жанрів.')
                    }
                >
                    {first
                        ? `«${first.name_ua || first.name_en || first.slug}» у ${percent(first.share)} завершених тайтлів`
                        : 'Аніме за роками й студіями'}
                </ChapterHead>
                {first && (
                    <div className={compare ? undefined : 'gr-solo'}>
                        <div className="gr gr-h">
                            <span />
                            <span className="gr-bar" />
                            <span>Список</span>
                            {compare && (
                                <>
                                    <span>Hikka</span>
                                    <span>
                                        <RecapHint
                                            aria-label="Що означає «У разах»?"
                                            className="cursor-help underline decoration-dotted underline-offset-4"
                                            description="2× означає, що в списку цей жанр трапляється вдвічі частіше, ніж на Hikka."
                                        >
                                            У разах
                                        </RecapHint>
                                    </span>
                                </>
                            )}
                        </div>
                        {visibleGenres.map((genre, i) => {
                            const other = hikka?.genres[genre.slug];
                            const multiplier = other
                                ? `${uk(Math.round((genre.share / other) * 10) / 10)}×`
                                : '—';
                            return (
                                <div
                                    className={i ? 'gr' : 'gr top'}
                                    key={genre.slug}
                                    data-scrub=""
                                >
                                    <span className="gr-name">
                                        {genre.name_ua ||
                                            genre.name_en ||
                                            genre.slug}
                                    </span>
                                    <div className="gr-bar">
                                        <i
                                            className="gr-f"
                                            style={{
                                                width: percentWidth(
                                                    genre.share,
                                                ),
                                            }}
                                        />
                                        {other != null && (
                                            <i
                                                className="gr-tick"
                                                style={{
                                                    left: percentWidth(other),
                                                }}
                                            />
                                        )}
                                    </div>
                                    <span className="n me">
                                        {percent(genre.share)}
                                    </span>
                                    {compare && (
                                        <>
                                            <span className="n">
                                                {other != null
                                                    ? percent(other)
                                                    : '—'}
                                            </span>
                                            <span className="n xr">
                                                {multiplier}
                                            </span>
                                        </>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
                <div className="tst-b">
                    {period && (
                        <figure className="age">
                            <ReleaseHeadline
                                period={period}
                                total={years.length}
                            />
                            {oldest && bins.length > 1 && (
                                <p className="lead">
                                    Найраніше вийшло аніме «
                                    <TitleLink item={oldest} />»
                                    {oldest.year && ` (${oldest.year})`}.
                                </p>
                            )}
                            <StitchChart
                                unit="тайтл."
                                columns={bins.map(({ year, count }) => ({
                                    key: String(year),
                                    value: count,
                                    label: `${year}, ${titles(count)}`,
                                    color:
                                        year >= period.start &&
                                        year <= period.end
                                            ? 'var(--pink)'
                                            : 'var(--mut)',
                                }))}
                                showRange
                            />
                            {undated > 0 && (
                                <figcaption className="how mt-2">
                                    Не враховано {uk(undated)} аніме без року
                                    виходу.
                                </figcaption>
                            )}
                        </figure>
                    )}
                    <div className="src">
                        {!!sourceRows.length && (
                            <div>
                                <h3 className="sv-h">Першоджерела аніме</h3>
                                <ul>
                                    {sourceRows.map(([key, value]) => (
                                        <li key={key}>
                                            <span>{sources[key] ?? key}</span>
                                            <b>{value}</b>
                                        </li>
                                    ))}
                                </ul>
                                {hikka?.sources.manga != null && (
                                    <p>
                                        За манґою створено{' '}
                                        {percent(
                                            (taste.sources.manga ?? 0) /
                                                sum(
                                                    Object.values(
                                                        taste.sources,
                                                    ),
                                                ),
                                        )}{' '}
                                        аніме зі списку. На Hikka ця частка
                                        становить {percent(hikka.sources.manga)}
                                        .
                                    </p>
                                )}
                            </div>
                        )}
                        {!!studios.length && (
                            <div>
                                <h3 className="sv-h">Студії року</h3>
                                <ul>
                                    {studios.map((row) => (
                                        <li key={row.name}>
                                            <span>{row.name}</span>
                                            <b>{row.count}</b>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
const percentWidth = (v: number) => `${v * 100}%`;

const states: Record<string, string> = {
    n: 'цього року',
    e: 'раніше',
    h: 'не завершено',
    o: 'не в списку',
};
export function Franchises({
    data,
}: {
    data: NonNullable<TasteData['franchises']>;
}) {
    const name = useRecapName();
    const [part, setPart] =
        useState<(typeof data.list)[number]['parts'][number]>();
    return (
        <section className="ch">
            <div className="w">
                <ChapterHead
                    label="Франшизи"
                    description={
                        <>
                            Найбільше тайтлів у франшизі «
                            <b>
                                <TitleLink item={data.largest.name} />
                            </b>
                            ». За весь час завершено {uk(data.largest.done)} із{' '}
                            {uk(data.largest.parts)}.
                        </>
                    }
                >
                    {quantity(data.total, 'франшиза', 'франшизи', 'франшиз')} за
                    рік, із них {quantity(data.new, 'нова', 'нові', 'нових')}
                </ChapterHead>
                <ol className="fr-l">
                    {data.list.map((row, i) => (
                        <li
                            key={row.name.slug}
                            className={i ? 'fr-r' : 'fr-r top'}
                        >
                            <div className="fr-n">
                                <TitleLink item={row.name} />
                            </div>
                            <div className="fr-s" data-scrub="">
                                {row.parts.map((p, j) => (
                                    <button
                                        type="button"
                                        className={`st part-${p.state}`}
                                        key={
                                            p.title.content_type + p.title.slug
                                        }
                                        style={
                                            {
                                                '--at':
                                                    (0.7 * j) /
                                                    row.parts.length,
                                            } as CSSProperties
                                        }
                                        tabIndex={j === 0 ? 0 : -1}
                                        onKeyDown={moveAlongRow}
                                        onPointerEnter={() => setPart(p)}
                                        onFocus={() => setPart(p)}
                                        onClick={() => setPart(p)}
                                        aria-label={
                                            name(p.title) +
                                            ' · ' +
                                            states[p.state]
                                        }
                                    >
                                        {p.state === 'o' ? (
                                            <Dot />
                                        ) : (
                                            <i
                                                className={
                                                    p.state === 'h'
                                                        ? 'stitch half'
                                                        : 'stitch'
                                                }
                                                aria-hidden
                                            />
                                        )}
                                    </button>
                                ))}
                                {row.total > row.parts.length &&
                                    `+${row.total - row.parts.length}`}
                            </div>
                            <p className="fr-c">
                                <b>{row.done}</b> з {row.total}
                            </p>
                        </li>
                    ))}
                </ol>
                <p className="qu-l fr-k">
                    <span className="part-n">
                        <i className="stitch" aria-hidden /> цього року
                    </span>
                    <span>
                        <i className="stitch" aria-hidden /> раніше
                    </span>
                    <span>
                        <i className="stitch half" aria-hidden /> не завершено
                    </span>
                    <span className="inline-flex items-center gap-2">
                        <Dot /> не в списку
                    </span>
                </p>
                <div className="part-info" aria-live="polite">
                    {part && (
                        <>
                            <Poster item={part.title} />
                            <div>
                                <TitleLink item={part.title} />
                                <p className="flex items-center gap-2 text-muted-foreground text-xs">
                                    {states[part.state]}{' '}
                                    {part.year && (
                                        <>
                                            <Dot />
                                            {part.year}
                                        </>
                                    )}
                                    {part.score ? (
                                        <>
                                            <Dot />
                                            <Score value={part.score} />
                                        </>
                                    ) : null}
                                </p>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </section>
    );
}

export function Together({
    data,
    hikka,
}: {
    data: Recap;
    hikka: NonNullable<Recap['hikka']>;
}) {
    const done = completed(data);
    const watched = hikka.top.filter((row) => row.user_completed).length;
    return (
        <section className="ch">
            <div className="w">
                <ChapterHead
                    label="Разом із Hikka"
                    description={
                        <>
                            Переглянуто до кінця{' '}
                            <b>
                                {watched} із {hikka.top.length}
                            </b>
                            .
                            {watched > 0 &&
                                watched < hikka.top.length &&
                                ' Галочка позначає переглянуті аніме.'}
                        </>
                    }
                >
                    Що найчастіше додивлялися на Hikka
                </ChapterHead>
                <ol className="hk8">
                    {hikka.top.map(
                        ({ title, user_completed, completions }, i) => (
                            <li
                                key={title.slug}
                                data-scrub=""
                                data-muted={
                                    (watched > 0 && !user_completed) ||
                                    undefined
                                }
                                style={{ '--at': i * 0.045 } as CSSProperties}
                            >
                                <Poster
                                    item={title}
                                    className="min-w-0"
                                    completed={user_completed}
                                    imagePreset="cardSm"
                                    leftSubtitle={quantity(
                                        completions,
                                        'глядач',
                                        'глядачі',
                                        'глядачів',
                                    )}
                                >
                                    <span className="absolute top-1 left-1 z-1 flex h-5 min-w-5 items-center justify-center rounded-sm bg-black/80 px-1 font-medium text-white text-xs tabular-nums">
                                        {i + 1}
                                    </span>
                                </Poster>
                            </li>
                        ),
                    )}
                </ol>
                {hikka.titles_percentile != null &&
                    hikka.titles_percentile > 0 && (
                        <div className="vs2">
                            <div className="vs2-t">
                                <p>
                                    <b>Завершено {titles(done)}.</b>{' '}
                                    {hikka.titles_percentile >= 0.99
                                        ? 'Цей результат входить до топ 1% серед активних користувачів Hikka.'
                                        : `Це більше, ніж у ${percent(hikka.titles_percentile)} активних користувачів Hikka.`}
                                </p>
                            </div>
                            <div className="vs2-c">
                                {[done, hikka.titles_median].map((v, i) => (
                                    <div
                                        key={i ? 'median' : 'user'}
                                        data-scrub=""
                                    >
                                        <span>
                                            {i ? 'Медіана Hikka' : 'Завершено'}
                                        </span>
                                        <b>{uk(v)}</b>
                                        <i
                                            className={i ? 'md' : ''}
                                            style={
                                                {
                                                    '--w': percentWidth(
                                                        v /
                                                            Math.max(
                                                                1,
                                                                done,
                                                                hikka.titles_median,
                                                            ),
                                                    ),
                                                } as CSSProperties
                                            }
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
            </div>
        </section>
    );
}
