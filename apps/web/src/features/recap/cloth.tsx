import { useEffect, useRef } from 'react';

import { clamp } from './format';

const glyphs = {
    2: [
        '..XXXX..',
        '.XXXXXX.',
        'XXX..XXX',
        'XX....XX',
        '......XX',
        '.....XXX',
        '....XXX.',
        '...XXX..',
        '..XXX...',
        '.XXX....',
        'XXXXXXXX',
        'XXXXXXXX',
    ],
    0: [
        '..XXXX..',
        '.XXXXXX.',
        'XXX..XXX',
        'XX....XX',
        'XX....XX',
        'XX....XX',
        'XX....XX',
        'XX....XX',
        'XX....XX',
        'XXX..XXX',
        '.XXXXXX.',
        '..XXXX..',
    ],
    6: [
        '..XXXX..',
        '.XXXXXX.',
        'XXX..XXX',
        'XX......',
        'XX......',
        'XXXXXX..',
        'XXXXXXX.',
        'XXX..XXX',
        'XX....XX',
        'XXX..XXX',
        '.XXXXXX.',
        '..XXXX..',
    ],
};
const palette = [
    '#1f4f8f',
    '#2f74c6',
    '#6c7fe2',
    '#a98af2',
    '#D691F7',
    '#f4d6ff',
];
export function stitch(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
    progress = 1,
) {
    const r = size * 0.33;
    ctx.lineWidth = Math.max(1, size * 0.23);
    ctx.lineCap = 'round';
    ctx.strokeStyle = color;
    for (const side of [-1, 1]) {
        const amount = clamp(progress * 2 - (side === 1 ? 1 : 0));
        if (!amount) break;
        ctx.globalAlpha = side === 1 ? 1 : 0.62;
        ctx.beginPath();
        ctx.moveTo(x - r, y - side * r);
        ctx.lineTo(x - r + 2 * r * amount, y + side * r * (2 * amount - 1));
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
}

// Draw each colour in one pass. The two moving wave centres form the
// contours, with a third local ripple following the pointer.
export function field(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    hero: boolean,
    time: number,
    pointer?: { x: number; y: number; k: number },
    colors = palette,
) {
    const mobile = w < 900;
    const cols = mobile ? 18 : 38,
        rows = mobile ? 26 : 12;
    const pitch = hero
        ? Math.max(
              8,
              Math.min(
                  (w * (mobile ? 0.8 : 0.72)) / cols,
                  (h * (mobile ? 0.42 : 0.4)) / rows,
              ),
          )
        : Math.max(14, w / 65);
    const ox = hero ? (w - cols * pitch) / 2 : 0,
        oy = hero ? h * (mobile ? 0.36 : 0.39) - (rows * pitch) / 2 : 0;
    const t = 1.3 + time * 0.00026;
    const ax = w * (0.22 + 0.1 * Math.sin(t * 0.7)),
        ay = h * (0.12 + 0.08 * Math.cos(t * 0.5));
    const bx = w * (0.82 + 0.08 * Math.cos(t * 0.6)),
        by = h * (0.3 + 0.1 * Math.sin(t * 0.4));
    const dots = new Path2D(),
        paths = colors.map(() => ({ under: new Path2D(), over: new Path2D() }));
    const radius = Math.max(0.7, pitch * 0.055);
    for (let j = -Math.ceil(oy / pitch); j < (h - oy) / pitch; j++) {
        const y = oy + (j + 0.5) * pitch;
        const mask = hero
            ? clamp((0.8 - y / h) / 0.8) ** 0.6
            : clamp(y / h) ** 0.6;
        for (let i = -Math.ceil(ox / pitch); i < (w - ox) / pitch; i++) {
            const x = ox + (i + 0.5) * pitch;
            const inside = hero && i >= -1 && i <= cols && j >= -1 && j <= rows;
            let wave =
                0.5 +
                0.27 *
                    Math.sin(
                        Math.hypot(x - ax, y - ay) / (pitch * 2.6) - t * 2,
                    ) +
                0.23 *
                    Math.sin(
                        Math.hypot(x - bx, y - by) / (pitch * 3.4) + t * 1.6,
                    );
            if (pointer && pointer.k > 0.01) {
                const d = Math.hypot(x - pointer.x, y - pointer.y) / pitch;
                wave +=
                    pointer.k *
                    0.55 *
                    Math.exp((-d * d) / 30) *
                    Math.cos(d / 1.15 - time * 0.012);
            }
            const band = inside
                ? 0
                : Math.floor(clamp((clamp(wave) * mask - 0.2) / 0.8) * 7);
            if (!band) {
                dots.moveTo(x + radius, y);
                dots.arc(x, y, radius, 0, Math.PI * 2);
                continue;
            }
            const { under, over } =
                    paths[Math.min(colors.length - 1, band - 1)],
                r = pitch * (0.16 + (0.3 * band) / 6);
            under.moveTo(x - r, y + r);
            under.lineTo(x + r, y - r);
            over.moveTo(x - r, y - r);
            over.lineTo(x + r, y + r);
        }
    }
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    ctx.fill(dots);
    ctx.lineCap = 'round';
    paths.forEach(({ under, over }, i) => {
        ctx.strokeStyle = colors[i];
        ctx.lineWidth = Math.max(1, pitch * (0.09 + (0.07 * (i + 1)) / 6));
        ctx.globalAlpha = 0.62;
        ctx.stroke(under);
        ctx.globalAlpha = 1;
        ctx.stroke(over);
    });
    if (!hero) return;
    let index = 0;
    for (const [digit, shape] of [
        glyphs[2],
        glyphs[0],
        glyphs[2],
        glyphs[6],
    ].entries()) {
        const x0 = (mobile ? digit % 2 : digit) * 10,
            y0 = mobile && digit > 1 ? 14 : 0;
        shape.forEach((row, y) => {
            for (let i = 0; i < 8; i++) {
                const x = y % 2 ? 7 - i : i;
                if (row[x] === 'X')
                    stitch(
                        ctx,
                        ox + (x0 + x + 0.5) * pitch,
                        oy + (y0 + y + 0.5) * pitch,
                        pitch,
                        '#fafafa',
                        // Overlap stitches so both diagonals last at least
                        // a frame without stretching the whole entrance.
                        clamp((time - 150 - index++ * 9) / 72),
                    );
            }
        });
    }
}

export default function Cloth({ hero = false }: { hero?: boolean }) {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const canvas = ref.current,
            ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        const motion = matchMedia('(prefers-reduced-motion: reduce)');
        const pointer = { x: 0, y: 0, k: 0 };
        const start = performance.now();
        let frame = 0,
            visible = false;
        function draw(now: number) {
            if (!canvas || !ctx) return;
            const w = canvas.clientWidth,
                h = canvas.clientHeight,
                d = Math.min(devicePixelRatio, 2);
            if (!w || !h) return;
            if (
                canvas.width !== Math.round(w * d) ||
                canvas.height !== Math.round(h * d)
            ) {
                canvas.width = Math.round(w * d);
                canvas.height = Math.round(h * d);
            }
            ctx.setTransform(d, 0, 0, d, 0, 0);
            ctx.clearRect(0, 0, w, h);
            field(
                ctx,
                w,
                h,
                hero,
                motion.matches ? 2800 : now - start,
                pointer,
            );
            pointer.k *= 0.965;
            if (visible && !motion.matches) frame = requestAnimationFrame(draw);
        }
        function restart() {
            cancelAnimationFrame(frame);
            draw(performance.now());
        }
        function move(e: PointerEvent) {
            const rect = canvas?.getBoundingClientRect();
            if (rect)
                Object.assign(pointer, {
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top,
                    k: 0.8,
                });
        }
        const resize = new ResizeObserver(restart);
        const observer = new IntersectionObserver((entries) => {
            visible = !!entries.at(-1)?.isIntersecting;
            restart();
        });
        resize.observe(canvas);
        observer.observe(canvas);
        const host = canvas.parentElement;
        host?.addEventListener('pointermove', move);
        motion.addEventListener('change', restart);
        return () => {
            resize.disconnect();
            observer.disconnect();
            cancelAnimationFrame(frame);
            motion.removeEventListener('change', restart);
            host?.removeEventListener('pointermove', move);
        };
    }, [hero]);
    return <canvas ref={ref} id={hero ? 'cvHero' : 'cvFt'} aria-hidden />;
}

// A repeating border of stitches leaves the centre clear for the charts.
// Each side moves by a fraction of the scroll distance, in one tile of space.
const borderStitches = [
    '....x........',
    '...xxx.......',
    '....x........',
    'x.......x....',
    'xx.....xxx...',
    'xxx.....x....',
    'xxxx.........',
    'xxx...x......',
    'xx...xxx.....',
    'x.....x......',
    '..........x..',
    '.........xxx.',
    '..x.......x..',
    '.xxx.........',
    '..x..........',
]
    .flatMap((line, y) =>
        Array.from(line, (cell, x) =>
            cell === 'x' ? `M${x * 19 + 4} ${y * 19 + 4}l9 9m-9 0l9 -9` : '',
        ),
    )
    .join('');

export function StitchField() {
    return (
        <div className="story-field" aria-hidden>
            {['left', 'right'].map((side) => (
                <svg aria-hidden className={side} key={side}>
                    <defs>
                        <pattern
                            id={`stitches-${side}`}
                            patternUnits="userSpaceOnUse"
                            width="260"
                            height="760"
                        >
                            <path
                                d={borderStitches}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                            />
                            <path
                                d={borderStitches}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                transform="translate(-48 420) scale(.72)"
                            />
                        </pattern>
                    </defs>
                    <rect
                        width="100%"
                        height="100%"
                        fill={`url(#stitches-${side})`}
                    />
                </svg>
            ))}
        </div>
    );
}
