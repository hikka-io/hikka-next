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
