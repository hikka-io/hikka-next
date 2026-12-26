import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useMarkRecapSeen, useRecapSeen } from './use-recap-seen';

function Story({ owner, section }: { owner?: string; section: string }) {
    useMarkRecapSeen(owner, section);
    return null;
}

function Profile({ viewer }: { viewer: string }) {
    return useRecapSeen(viewer) ? 'cards' : 'link';
}

describe('recap spoiler protection', () => {
    let root: Root;
    let host: HTMLElement;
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

    it('only records an owner who reaches the last chapter, per account and year', async () => {
        await act(async () =>
            root.render(<Story owner="one" section="start" />),
        );
        await act(async () =>
            root.render(<Story owner="one" section="persona" />),
        );
        await act(async () => root.render(<Story section="share" />));
        expect(localStorage.length).toBe(0);
        await act(async () =>
            root.render(<Story owner="one" section="share" />),
        );
        expect(localStorage.length).toBe(1);
        expect(localStorage.key(0)).toContain('year-summary-2026');
        expect(renderToStaticMarkup(<Profile viewer="one" />)).toBe('link');
        await act(async () => root.render(<Profile viewer="one" />));
        expect(host.textContent).toBe('cards');
        await act(async () => root.render(<Profile viewer="two" />));
        expect(host.textContent).toBe('link');
    });

    it('defaults to the compact link when storage is unavailable', async () => {
        vi.stubGlobal('localStorage', {
            getItem: () => {
                throw new Error('blocked');
            },
            setItem: () => {
                throw new Error('blocked');
            },
        });
        await act(async () =>
            root.render(<Story owner="one" section="share" />),
        );
        await act(async () => root.render(<Profile viewer="one" />));
        expect(host.textContent).toBe('link');
    });
});
