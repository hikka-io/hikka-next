import { useEffect, useId, useMemo, useRef } from 'react';

import { Dot, Folio, Poster, Score, TitleLink } from './elements';
import { clamp, quantity, uk } from './format';
import { rarityLabel } from './ornament';
import type { Recap, Title } from './types';
import { useProgress } from './use-progress';
import { useRecapName } from './use-recap-name';

type Selection = { title: Title; list_count: number; score?: number };

const side = 80;
const dots = side * side;

function gemDots(lit: number) {
    let path = '';
    for (let i = 0; i < lit; i++) {
        const x = i % side;
        const y = Math.floor(i / side);
        path += `M${x + 0.5} ${y + 0.5}h0`;
    }
    return path;
}

function GemComparison({ item, users }: { item: Selection; users: number }) {
    const pattern = useId();
    const share = item.list_count / users;
    // Keep at least one lit dot for a rare title even in a very large community.
    // The label gives the exact number of users represented by the sampled grid.
    const lit = clamp(Math.round(share * dots), item.list_count ? 1 : 0, dots);
    const path = useMemo(() => gemDots(lit), [lit]);
    return (
        <figure className="gm-r">
            <figcaption>
                <div className="gm-cap">
                    <b>
                        {uk(item.list_count)} <small>із {uk(users)}</small>
                    </b>
                    <span>
                        {share ? rarityLabel(share) : '0%'} користувачів
                    </span>
                </div>
                <TitleLink item={item.title} />
            </figcaption>
            <svg viewBox={`0 0 ${side} ${side}`} aria-hidden>
                <defs>
                    <pattern
                        id={pattern}
                        width="1"
                        height="1"
                        patternUnits="userSpaceOnUse"
                    >
                        <circle cx=".5" cy=".5" r=".23" fill="var(--line2)" />
                    </pattern>
                </defs>
                <rect width={side} height={side} fill={`url(#${pattern})`} />
                <path
                    stroke="var(--mint)"
                    strokeWidth=".86"
                    strokeLinecap="round"
                    d={path}
                />
            </svg>
        </figure>
    );
}

export default function Gems({
    gems,
    users,
    popular,
}: {
    gems: NonNullable<Recap['gems']>;
    users: number;
    popular?: Selection | null;
}) {
    const name = useRecapName();
    const { ref, progress, seek } = useProgress(0);
    const list = useRef<HTMLUListElement>(null);
    const compare =
        popular &&
        !gems.titles.some(
            ({ title }) =>
                title.content_type === popular.title.content_type &&
                title.slug === popular.title.slug,
        );
    const rows: Selection[] = compare ? [...gems.titles, popular] : gems.titles;
    const position = clamp((progress - 0.05) / 0.9) * (rows.length - 1);
    const index = Math.round(position);
    const chosen = rows[index];
    useEffect(() => {
        const host = list.current;
        const selected = host?.children[index];
        if (
            !host ||
            !(selected instanceof HTMLElement) ||
            host.scrollWidth <= host.clientWidth
        )
            return;
        host.scrollTo({
            left:
                selected.offsetLeft -
                (host.clientWidth - selected.offsetWidth) / 2,
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                ? 'instant'
                : 'smooth',
        });
    }, [index]);
    return (
        <section className="gm" ref={ref}>
            <div className="stage gm-stage">
                <div className="w">
                    <div className="gm-l">
                        <Folio>Перлини</Folio>
                        <h2 className="h">
                            {quantity(
                                gems.count,
                                'рідкісна знахідка',
                                'рідкісні знахідки',
                                'рідкісних знахідок',
                            )}
                        </h2>
                        <p className="lead">
                            Ці тайтли завершено з оцінкою від 8. У своєму
                            форматі вони входять до 10% тих, які найрідше
                            додають до списків. Зелені крапки показують, яка
                            частка користувачів додала тайтл.
                        </p>
                        <ul className="gm-list" ref={list}>
                            {rows.map((row, i) => (
                                <li
                                    key={
                                        row === popular
                                            ? 'popular'
                                            : row.title.content_type +
                                              row.title.slug
                                    }
                                    className={row === popular ? 'vs' : ''}
                                >
                                    <Poster item={row.title} />
                                    <button
                                        type="button"
                                        aria-pressed={chosen === row}
                                        onClick={() =>
                                            seek(
                                                0.05 +
                                                    (0.9 * i) /
                                                        Math.max(
                                                            1,
                                                            rows.length - 1,
                                                        ),
                                            )
                                        }
                                    >
                                        <span>
                                            <b>{name(row.title)}</b>
                                            <small className="inline-flex items-center gap-2">
                                                {row === popular ? (
                                                    'Для порівняння'
                                                ) : (
                                                    <>
                                                        {row.title.year}
                                                        {row.title.year &&
                                                            row.score !=
                                                                null && <Dot />}
                                                        {row.score != null && (
                                                            <Score
                                                                value={
                                                                    row.score
                                                                }
                                                            />
                                                        )}
                                                    </>
                                                )}
                                            </small>
                                        </span>
                                        <span className="n">
                                            {uk(row.list_count)}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <GemComparison
                        key={chosen.title.content_type + chosen.title.slug}
                        item={chosen}
                        users={users}
                    />
                </div>
            </div>
        </section>
    );
}
