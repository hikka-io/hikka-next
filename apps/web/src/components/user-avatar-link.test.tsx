import { act, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RECAP_NAME } from '@hikka/core';

import { markRecapOpened } from '@/utils/recap-opened';

import UserAvatar from './user-avatar';
import UserAvatarLink from './user-avatar-link';

vi.mock('@/utils/navigation', () => ({
    Link: ({ to, ...props }: ComponentProps<'a'> & { to: string }) => (
        <a href={to} {...props} />
    ),
}));

const author = (flags?: string[], username = 'Reader') => ({
    username,
    avatar: 'https://example.test/a.png',
    flags,
});

describe('UserAvatar', () => {
    it('shows the initial when the picture fails, and tries a new picture', async () => {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        const host = document.createElement('div');
        const root = createRoot(host);
        const show = (avatar: string) =>
            act(async () =>
                root.render(
                    <UserAvatar user={{ username: 'Reader', avatar }} />,
                ),
            );

        await show('https://example.test/a.png');
        await act(async () =>
            host.querySelector('img')?.dispatchEvent(new Event('error')),
        );
        expect(host.querySelector('img')).toBeNull();
        expect(host.textContent).toBe('R');

        await show('https://example.test/b.png');
        expect(host.querySelector('img')).not.toBeNull();
        await act(async () => root.unmount());
        vi.unstubAllGlobals();
    });
});

describe('UserAvatarLink', () => {
    it('rings a post author with a public recap and opens it', () => {
        const html = renderToStaticMarkup(
            <UserAvatarLink story user={author([RECAP_NAME])} />,
        );
        expect(html).toContain('href="/recap/2026/Reader"');
        expect(html).toContain('data-slot="avatar-ring"');
    });

    it.each([
        ['outside posts', false, [RECAP_NAME]],
        ['without a public recap', true, []],
        ['without flags', true, undefined],
    ])('opens the profile without a ring %s', (_, story, flags) => {
        const html = renderToStaticMarkup(
            <UserAvatarLink story={story} user={author(flags)} />,
        );
        expect(html).toContain('href="/u/Reader"');
        expect(html).not.toContain('avatar-ring');
    });

    describe('after the recap is opened', () => {
        let host: HTMLElement;
        let root: Root;
        beforeEach(() => {
            vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
            host = document.createElement('div');
            root = createRoot(host);
        });
        afterEach(async () => {
            await act(async () => root.unmount());
            vi.unstubAllGlobals();
            localStorage.clear();
        });

        it('mutes only that ring, whatever the username case', async () => {
            await act(async () =>
                root.render(
                    <>
                        <UserAvatarLink story user={author([RECAP_NAME])} />
                        <UserAvatarLink
                            story
                            user={author([RECAP_NAME], 'Other')}
                        />
                    </>,
                ),
            );
            expect(host.querySelectorAll('[data-seen]')).toHaveLength(0);

            await act(async () => markRecapOpened('READER'));

            const rings = host.querySelectorAll('[data-slot="avatar-ring"]');
            expect(rings).toHaveLength(2);
            expect(rings[0].hasAttribute('data-seen')).toBe(true);
            expect(rings[1].hasAttribute('data-seen')).toBe(false);
            expect(
                [...host.querySelectorAll('a')].map((a) =>
                    a.getAttribute('aria-label'),
                ),
            ).toEqual([
                'Підсумки 2026 · @Reader, вже відкрито',
                'Підсумки 2026 · @Other',
            ]);
        });
    });
});
