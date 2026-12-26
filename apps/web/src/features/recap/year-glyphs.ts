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

export const yearGlyphs = [glyphs[2], glyphs[0], glyphs[2], glyphs[6]];
export const yearRows = yearGlyphs[0].map((_, i) =>
    yearGlyphs.map((digit) => digit[i]).join('..'),
);
