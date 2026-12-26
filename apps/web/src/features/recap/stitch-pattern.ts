const motif = [
    'b.....v.....b.....p.....',
    '.b...v.v...b.....p.p....',
    '..b.v...v.b...v...p...v.',
    '...v..p..v...vvv.....vvv',
    '..v..ppp..v...v...b...v.',
    '.v..p.p.p..v.....bbb....',
    'v..ppp.ppp..v...bb.bb...',
];
export const stitchRows = [...motif, ...motif.slice(0, -1).reverse()];

export const threads: Record<string, string> = {
    b: '#6595ef',
    v: '#bd8af3',
    p: '#f487b8',
};

export const waveColors = [
    '#1f4f8f',
    '#2f74c6',
    '#6c7fe2',
    '#a98af2',
    '#D691F7',
    '#f4d6ff',
];

// The recap canvas animates these waves. The link preview samples one frame.
export function waveField(w: number, h: number, pitch: number, t: number) {
    const ax = w * (0.22 + 0.1 * Math.sin(t * 0.7)),
        ay = h * (0.12 + 0.08 * Math.cos(t * 0.5));
    const bx = w * (0.82 + 0.08 * Math.cos(t * 0.6)),
        by = h * (0.3 + 0.1 * Math.sin(t * 0.4));
    return (x: number, y: number) =>
        0.5 +
        0.27 * Math.sin(Math.hypot(x - ax, y - ay) / (pitch * 2.6) - t * 2) +
        0.23 * Math.sin(Math.hypot(x - bx, y - by) / (pitch * 3.4) + t * 1.6);
}
