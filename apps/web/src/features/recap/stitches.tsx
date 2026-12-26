import { useId } from 'react';

import HikkaLogoMono from '@/components/icons/custom/HikkaLogoMono';
import { cn } from '@/utils/cn';

import { stitchRows, threads } from './stitch-pattern';
import { yearGlyphs } from './year-glyphs';

// One square per stitch, grouped into horizontal runs to keep the SVG small.
function runs(rows: string[], thread: RegExp) {
    return rows
        .flatMap((row, y) =>
            Array.from(
                row.matchAll(thread),
                (match) =>
                    `M${match.index * 10} ${y * 10}h${match[0].length * 10}v10H${match.index * 10}Z`,
            ),
        )
        .join('');
}

const year = runs(
    yearGlyphs[0].map((_, i) => yearGlyphs.map((digit) => digit[i]).join('..')),
    /X+/g,
);

function Thread({ id, color }: { id: string; color: string }) {
    return (
        <pattern id={id} patternUnits="userSpaceOnUse" width="10" height="10">
            <g stroke={color} strokeLinecap="round" strokeWidth="2.3">
                <path d="M2 8L8 2" opacity=".62" />
                <path d="M2 2L8 8" />
            </g>
        </pattern>
    );
}

export function StitchedYear({ className }: { className: string }) {
    const id = useId();
    return (
        <svg aria-hidden viewBox="0 0 380 120" className={className}>
            <defs>
                <Thread id={id} color="currentColor" />
            </defs>
            <path d={year} fill={`url(#${id})`} />
        </svg>
    );
}

const band = Object.entries(threads).map(([key, color]) => ({
    color,
    path: runs(stitchRows, new RegExp(`${key}+`, 'g')),
}));

export function StitchBand({ className }: { className?: string }) {
    const id = useId();
    return (
        <svg
            aria-hidden
            className={cn(
                'mask-x-from-60% pointer-events-none h-[130px] w-full select-none',
                className,
            )}
        >
            <defs>
                {band.map(({ color }) => (
                    <Thread
                        key={color}
                        id={id + color.slice(1)}
                        color={color}
                    />
                ))}
                <pattern
                    id={id}
                    patternUnits="userSpaceOnUse"
                    width="240"
                    height="130"
                >
                    {band.map(({ color, path }) => (
                        <path
                            key={color}
                            d={path}
                            fill={`url(#${id + color.slice(1)})`}
                        />
                    ))}
                </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${id})`} />
        </svg>
    );
}

const border = [
    'X....X....X',
    '.X..XXX..X.',
    '..XX.X.XX..',
    '..X..X..X..',
    '.X..X.X..X.',
    'X..X...X..X',
    '..X.....X..',
    '.X.......X.',
    'X.........X',
];
const cover = runs(
    [...border, '...........', ...border.slice().reverse()],
    /X+/g,
);

export function CardCover({ front }: { front: boolean }) {
    const id = useId();
    return (
        <svg
            aria-hidden
            viewBox="0 0 110 190"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 size-full"
        >
            <defs>
                <Thread id={id} color="currentColor" />
            </defs>
            <path fill={`url(#${id})`} opacity=".85" d={cover} />
            {front && (
                <HikkaLogoMono
                    x={23}
                    y={63}
                    width={64}
                    height={64}
                    color="white"
                />
            )}
        </svg>
    );
}
