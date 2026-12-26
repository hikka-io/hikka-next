import {
    type CSSProperties,
    createContext,
    type KeyboardEvent,
    type ReactNode,
    useContext,
} from 'react';

import { contentPath } from '@hikka/core';

import PosterCard, {
    type PosterCardProps,
} from '@/components/content-card/poster-card';
import {
    CharacterTooltip,
    MediaTooltip,
    PersonTooltip,
    UserTooltip,
} from '@/components/content-card/tooltips';
import MaterialSymbolsStarRounded from '@/components/icons/material-symbols/MaterialSymbolsStarRounded';
import UserAvatar from '@/components/user-avatar';
import { useTitle } from '@/services/session';
import { Link } from '@/utils/navigation';

import { name, uk } from './format';
import type { Content } from './types';

export { Dot } from './dot';

export const ChapterContext = createContext(0);

// Five columns per digit. Light the stitches in reading order as the
// heading enters the viewport, keeping the unlit grid behind them.
const digits = [
    [14, 17, 17, 17, 17, 17, 14],
    [4, 12, 4, 4, 4, 4, 14],
    [14, 17, 1, 2, 4, 8, 31],
    [14, 17, 1, 6, 1, 17, 14],
    [2, 6, 10, 18, 31, 2, 2],
    [31, 16, 30, 1, 1, 17, 14],
    [6, 8, 16, 30, 17, 17, 14],
    [31, 1, 2, 4, 8, 8, 8],
    [14, 17, 17, 14, 17, 17, 14],
    [14, 17, 17, 15, 1, 2, 12],
];
/** A number that changes on scroll: assistive technology reads only the result. */
export function Counted({
    children,
    result,
}: {
    children: ReactNode;
    result: ReactNode;
}) {
    return (
        <>
            <span aria-hidden>{children}</span>
            <span className="sr-only">{result}</span>
        </>
    );
}

export function Folio({ children }: { children: string }) {
    const chapter = useContext(ChapterContext);
    const glyphs = Array.from(String(chapter), (n) => digits[Number(n)]);
    const width = glyphs.length * 36 - 6;
    const dots = glyphs.flatMap((glyph, i) =>
        glyph.flatMap((row, y) =>
            [16, 8, 4, 2, 1].map((bit, x) => ({
                cx: i * 36 + x * 6 + 3,
                cy: y * 6 + 3,
                lit: Boolean(row & bit),
            })),
        ),
    );
    const lit = dots.filter((d) => d.lit);
    return (
        <p className="folio" data-scrub="">
            <svg
                aria-hidden
                className="f-dm"
                viewBox={`0 0 ${width} 42`}
                width={width}
                height="42"
            >
                {dots.map(({ cx, cy }) => (
                    <circle key={cy * 100 + cx} cx={cx} cy={cy} r="1" />
                ))}
                {lit.map(({ cx, cy }, i) => (
                    <circle
                        key={cy * 100 + cx}
                        cx={cx}
                        cy={cy}
                        r="2.3"
                        className="lit"
                        style={{ '--at': i / lit.length } as CSSProperties}
                    />
                ))}
            </svg>
            <span>{children}</span>
        </p>
    );
}

export function ChapterHead({
    label,
    children,
    description,
}: {
    label: string;
    children: ReactNode;
    description?: ReactNode;
}) {
    return (
        <div className="chapter-head" data-scrub="">
            <Folio>{label}</Folio>
            <h2 className="h">{children}</h2>
            {description && <p className="lead">{description}</p>}
        </div>
    );
}

// Keep dense data rows to one tab stop, with arrow keys for individual items.
export function moveAlongRow(
    event: KeyboardEvent<HTMLButtonElement | HTMLAnchorElement>,
) {
    const current = event.currentTarget;
    const row = current.parentElement;
    if (!row) return;
    const controls = Array.from(
        row.querySelectorAll<HTMLButtonElement | HTMLAnchorElement>(
            'button, a[href]',
        ),
    );
    const index = controls.indexOf(current);
    const next =
        event.key === 'Home'
            ? controls[0]
            : event.key === 'End'
              ? controls.at(-1)
              : event.key === 'ArrowLeft'
                ? controls[index - 1]
                : event.key === 'ArrowRight'
                  ? controls[index + 1]
                  : null;
    if (next) {
        event.preventDefault();
        next.focus();
    }
}

export function Score({
    value,
    label,
    mutedStar = false,
}: {
    value: number;
    label?: string;
    mutedStar?: boolean;
}) {
    return (
        <span className="inline-flex items-center gap-0.5 whitespace-nowrap font-medium tabular-nums">
            {label && <span className="mr-0.5 font-normal">{label} </span>}
            {uk(value)}
            <span className="sr-only"> з 10</span>
            <MaterialSymbolsStarRounded
                aria-hidden
                className={
                    mutedStar ? 'text-muted-foreground' : 'text-yellow-400'
                }
            />
        </span>
    );
}

function preview(item: Content, trigger: ReactNode) {
    const { content_type: type, slug } = item;
    if (!slug) return trigger;
    switch (type) {
        case 'anime':
        case 'manga':
        case 'novel':
            return (
                <MediaTooltip type={type} slug={slug}>
                    {trigger}
                </MediaTooltip>
            );
        case 'person':
            return <PersonTooltip slug={slug}>{trigger}</PersonTooltip>;
        case 'character':
            return <CharacterTooltip slug={slug}>{trigger}</CharacterTooltip>;
        default:
            return trigger;
    }
}

function href(item: Content) {
    return item.content_type && item.slug
        ? contentPath(item.content_type, item.slug)
        : undefined;
}

// Digest previews have no tracking or synopsis fields. Let Hikka fetch
// complete media details lazily on hover, just like a reference in an article.
export function Poster({
    item,
    completed,
    imagePreset = 'cardXs',
    ...props
}: { item: Content; completed?: boolean } & Pick<
    PosterCardProps,
    'className' | 'imagePreset' | 'children' | 'leftSubtitle'
>) {
    const title = useTitle(item) || name(item);
    return (
        <PosterCard
            className="po shrink-0"
            containerClassName={
                imagePreset === 'cardXs' ? 'rounded-(--base-radius)' : undefined
            }
            image={item.image}
            imagePreset={imagePreset}
            imageProps={{ alt: title, loading: 'lazy' }}
            to={href(item)}
            linkProps={{
                'aria-label': completed ? `${title}, завершено` : title,
            }}
            renderTooltip={(trigger) => preview(item, trigger)}
            title={props.leftSubtitle ? title : undefined}
            status={
                completed ? { kind: 'watch', value: 'completed' } : undefined
            }
            statusSize="sm"
            {...props}
        />
    );
}

export function TitleLink({ item }: { item: Content }) {
    const title = useTitle(item) || name(item);
    const to = href(item);
    return to
        ? preview(
              item,
              <Link className="recap-link" to={to}>
                  {title}
              </Link>,
          )
        : title;
}

export function TitlePreview({
    item,
    label,
    children,
}: {
    item: Content | string;
    label?: string;
    children: ReactNode;
}) {
    return (
        <div className="title-preview">
            {typeof item !== 'string' && <Poster item={item} />}
            <div className="min-w-0">
                <h3>
                    {typeof item === 'string' ? (
                        item
                    ) : (
                        <TitleLink item={item} />
                    )}
                </h3>
                {label && <p>{label}</p>}
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                    {children}
                </p>
            </div>
        </div>
    );
}

export function ProfileLink({
    username,
    avatar,
    children,
    className,
}: {
    username: string;
    avatar?: string | null;
    children?: ReactNode;
    className?: string;
}) {
    return (
        <UserTooltip username={username}>
            <Link className={className} to={`/u/${username}`}>
                <UserAvatar
                    user={{ username, avatar: avatar ?? undefined }}
                    size="lg"
                />
                <span className="min-w-0">
                    <b>@{username}</b>
                    {children}
                </span>
            </Link>
        </UserTooltip>
    );
}
