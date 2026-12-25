import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it, vi } from 'vitest';

import { RECAP_NAME } from '@hikka/core';

import AuthorAvatar from './author-avatar';

vi.mock('@/utils/navigation', () => ({
    Link: ({ to, children }: { to: string; children?: ReactNode }) => (
        <a href={to}>{children}</a>
    ),
}));

const render = (flags?: string[]) =>
    renderToStaticMarkup(
        <AuthorAvatar user={{ username: 'Reader', avatar: 'a.png', flags }} />,
    );

describe('AuthorAvatar', () => {
    it('frames the avatar and opens the recap while it is public', () => {
        const html = render([RECAP_NAME]);
        expect(html).toContain('href="/recap/2026/Reader"');
        expect(html).toContain('data-slot="recap-frame"');
    });

    it.each([[undefined], [[]], [['year-summary-2025']]])(
        'opens the profile without a frame for flags %j',
        (flags) => {
            const html = render(flags);
            expect(html).toContain('href="/u/Reader"');
            expect(html).not.toContain('recap-frame');
        },
    );
});
