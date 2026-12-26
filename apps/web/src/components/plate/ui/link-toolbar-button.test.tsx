import { act, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

import { createPlateEditor, Plate, PlateContent } from 'platejs/react';
import { expect, it, vi } from 'vitest';

import { LinkKit } from '../editor/plugins/link-kit';
import { getArticleDocument } from '../editor/value/submit-value';
import { LinkToolbarButton } from './link-toolbar-button';
import { Toolbar } from './toolbar';

(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

type Children = { children: ReactNode };

vi.mock('@/components/ui/responsive-modal', () => ({
    ResponsiveModal: ({ open, children }: Children & { open: boolean }) =>
        open ? children : null,
    ResponsiveModalContent: ({ children }: Children) => children,
    ResponsiveModalFooter: ({ children }: Children) => children,
}));

it.each(['active', 'blurred', 'none'])(
    'keeps the dialog usable after the toolbar disappears (selection: %s)',
    async (selection) => {
        const editor = createPlateEditor({
            plugins: LinkKit,
            value: [{ type: 'p', children: [{ text: 'See Hikka.' }] }],
        });
        const container = document.createElement('div');
        document.body.append(container);
        const root = createRoot(container);
        const render = (showToolbar: boolean) =>
            act(async () =>
                root.render(
                    <Plate editor={editor}>
                        <PlateContent />
                        {showToolbar && (
                            <Toolbar>
                                <LinkToolbarButton />
                            </Toolbar>
                        )}
                    </Plate>,
                ),
            );

        try {
            await render(true);
            await act(async () => {
                if (selection === 'none') return;
                editor.tf.select({
                    anchor: { path: [0, 0], offset: 4 },
                    focus: { path: [0, 0], offset: 9 },
                });
                if (selection === 'blurred') editor.tf.deselect();
            });
            await act(async () =>
                container
                    .querySelector<HTMLButtonElement>(
                        '[aria-label="Посилання"]',
                    )
                    ?.click(),
            );
            expect(
                container.querySelector<HTMLInputElement>('#text')?.value,
            ).toBe(selection === 'none' ? '' : 'Hikka');

            // Pointer down in the modal dismisses the selection toolbar.
            await render(false);
            const input = container.querySelector<HTMLInputElement>('#url');
            expect(input).not.toBeNull();
            const url = 'https://hikka.io/anime?year=2026#releases';
            await act(async () => {
                const setter = Object.getOwnPropertyDescriptor(
                    HTMLInputElement.prototype,
                    'value',
                )?.set;
                setter?.call(input, url);
                input?.dispatchEvent(new Event('input', { bubbles: true }));
            });
            await act(async () => {
                container
                    .querySelector<HTMLButtonElement>('button[type=submit]')
                    ?.click();
            });

            expect(getArticleDocument(editor.children)).toEqual([
                {
                    type: 'p',
                    children: [
                        { text: selection === 'none' ? 'See Hikka.' : 'See ' },
                        {
                            type: 'a',
                            url,
                            children: [
                                { text: selection === 'none' ? url : 'Hikka' },
                            ],
                        },
                        { text: selection === 'none' ? '' : '.' },
                    ],
                },
            ]);
        } finally {
            await act(async () => root.unmount());
            container.remove();
        }
    },
);
