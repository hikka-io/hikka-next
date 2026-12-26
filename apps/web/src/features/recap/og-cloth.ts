import { clamp } from './format';
import { stitchRows, threads, waveColors, waveField } from './stitch-pattern';
import { yearRows } from './year-glyphs';

const WIDTH = 1200;
const HEIGHT = 630;
const PITCH = 22;
const BORDER_PITCH = 7;

function stitch(
    x: number,
    y: number,
    pitch: number,
    color: string,
    opacity = 1,
    band = 0,
) {
    const radius = pitch * (band ? 0.16 + 0.05 * band : 0.33);
    const width = pitch * (band ? 0.09 + (0.07 * band) / 6 : 0.23);
    const r = Number(radius.toFixed(1));
    const length = (2 * r).toFixed(1);
    const left = (x - r).toFixed(1);
    return `<g opacity="${opacity.toFixed(1)}" stroke="${color}" stroke-width="${width.toFixed(1)}" stroke-linecap="round">
        <path d="M${left} ${(y + r).toFixed(1)}l${length} -${length}" opacity=".62"/>
        <path d="M${left} ${(y - r).toFixed(1)}l${length} ${length}"/>
    </g>`;
}

function smooth(n: number) {
    const t = clamp(n);
    return t * t * (3 - 2 * t);
}

// Dim the two stitches closest to the white digits so their edges stay crisp.
function waveOpacity(col: number, row: number) {
    let distance = 5;
    for (let y = -2; y <= 2; y++) {
        for (let x = -2; x <= 2; x++) {
            if (yearRows[row + y]?.[col + x] === 'X') {
                distance = Math.min(distance, x * x + y * y);
            }
        }
    }
    return [0, 0.28, 0.5, 0.72, 0.72, 1][distance];
}

export function drawCloth() {
    const waveAt = waveField(WIDTH, HEIGHT, PITCH, 3.35);
    const left = (WIDTH - yearRows[0].length * PITCH) / 2;
    const top = 118;
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">`;
    let year = '';
    const cols = (WIDTH - left) / PITCH;
    const rows = (HEIGHT - top) / PITCH;
    for (let col = -Math.ceil(left / PITCH); col < cols; col++) {
        const x = left + (col + 0.5) * PITCH;
        for (let row = -Math.ceil(top / PITCH); row < rows; row++) {
            const y = top + (row + 0.5) * PITCH;
            const opacity = waveOpacity(col, row);
            if (!opacity) {
                year += stitch(x, y, PITCH, '#fafafa');
                continue;
            }
            const wave = waveAt(x, y) * clamp(1 - y / 1600) ** 0.6;
            const band = Math.min(
                waveColors.length,
                Math.floor(clamp((wave - 0.2) / 0.8) * 7),
            );
            // Leave room for the wordmark and heading, then fade out before the stats.
            const header =
                0.24 +
                0.76 * smooth((y - 45) / 85) +
                0.55 * smooth((x - 245) / 130) * smooth((900 - x) / 130);
            const alpha = clamp(
                opacity * header * (1 - smooth((y - 334) / 100)),
            );
            svg +=
                band && alpha > 0.07
                    ? stitch(x, y, PITCH, waveColors[band - 1], alpha, band)
                    : `<circle cx="${x}" cy="${y}" r="1.3" fill="#222"/>`;
        }
    }
    svg += year;
    const center = Math.round(WIDTH / 2 / BORDER_PITCH);
    stitchRows.forEach((row, i) => {
        const y = 519 + (i + 0.5) * BORDER_PITCH;
        for (let col = 0; col * BORDER_PITCH < WIDTH; col++) {
            const thread = row.at((col - center + 6) % row.length);
            if (thread && threads[thread]) {
                svg += stitch(
                    col * BORDER_PITCH,
                    y,
                    BORDER_PITCH,
                    threads[thread],
                );
            }
        }
    });
    return `data:image/svg+xml;base64,${btoa(`${svg}</svg>`)}`;
}
