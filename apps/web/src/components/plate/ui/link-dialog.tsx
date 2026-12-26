import React, { type FC, useCallback, useRef, useState } from 'react';

import { upsertLink } from '@platejs/link';
import { KEYS, type TLinkElement } from 'platejs';
import type { PlateEditor } from 'platejs/react';
import { useEditorRef } from 'platejs/react';
import type { BaseRange } from 'slate';

import { useAppForm } from '@/components/form';
import { Button } from '@/components/ui/button';
import {
    ResponsiveModal,
    ResponsiveModalContent,
    ResponsiveModalFooter,
} from '@/components/ui/responsive-modal';
import { z } from '@/utils/i18n-zod';

import { restoreSelection } from '../editor/transforms';

export const linkFormSchema = z.object({
    url: z.string().url(),
    text: z.string().optional(),
});

type FormValues = z.infer<typeof linkFormSchema>;

interface LinkDialogState {
    open: boolean;
    defaultValues: FormValues;
}

export function getLinkDialogDefaults(editor: PlateEditor): FormValues {
    const linkEntry = editor.api.above<TLinkElement>({
        match: { type: editor.getType(KEYS.link) },
    });

    if (linkEntry) {
        const [linkNode, linkPath] = linkEntry;

        return { url: linkNode.url ?? '', text: editor.api.string(linkPath) };
    }

    const selectedText =
        editor.selection && !editor.api.isCollapsed()
            ? editor.api.string(editor.selection)
            : '';

    return { url: '', text: selectedText };
}

function useLinkDialog(editor: PlateEditor) {
    const [state, setState] = useState<LinkDialogState>({
        open: false,
        defaultValues: { url: '', text: '' },
    });
    const savedSelection = useRef<BaseRange | null>(null);

    const openDialog = useCallback(() => {
        restoreSelection(editor);
        savedSelection.current = editor.selection
            ? { ...editor.selection }
            : null;

        setState({ open: true, defaultValues: getLinkDialogDefaults(editor) });
    }, [editor]);

    const onSubmit = useCallback(
        (values: FormValues) => {
            if (savedSelection.current) {
                editor.tf.select(savedSelection.current);
            }

            upsertLink(editor, {
                url: values.url,
                text: values.text || undefined,
                skipValidation: true,
            });

            setState((prev) => ({ ...prev, open: false }));
            editor.tf.focus();
        },
        [editor],
    );

    const onOpenChange = useCallback(
        (open: boolean) => {
            setState((prev) => ({ ...prev, open }));

            if (!open) {
                if (savedSelection.current) {
                    editor.tf.select(savedSelection.current);
                }

                editor.tf.focus();
            }
        },
        [editor],
    );

    return {
        open: state.open,
        defaultValues: state.defaultValues,
        openDialog,
        onSubmit,
        onOpenChange,
    };
}

type LinkDialogFormProps = {
    defaultValues: FormValues;
    onSubmit: (values: FormValues) => void;
    onClose: () => void;
};

const LinkDialogForm: FC<LinkDialogFormProps> = ({
    defaultValues,
    onSubmit,
    onClose,
}) => {
    const form = useAppForm({
        defaultValues,
        validators: { onSubmit: linkFormSchema },
        onSubmit: async ({ value }) => {
            onSubmit(value);
        },
    });

    return (
        <form.AppForm>
            <form.Form className="contents">
                <div className="-m-4 flex flex-1 flex-col gap-6 overflow-y-scroll p-4">
                    <form.AppField
                        name="url"
                        children={(field) => (
                            <field.TextField
                                label="Посилання"
                                placeholder="https://example.com"
                            />
                        )}
                    />
                    <form.AppField
                        name="text"
                        children={(field) => (
                            <field.TextField
                                label="Текст відображення"
                                placeholder="Введіть текст"
                            />
                        )}
                    />
                </div>
                <ResponsiveModalFooter>
                    <Button
                        onClick={onClose}
                        type="button"
                        variant="outline"
                        size="md"
                    >
                        Скасувати
                    </Button>
                    <Button type="submit" size="md">
                        Прийняти
                    </Button>
                </ResponsiveModalFooter>
            </form.Form>
        </form.AppForm>
    );
};

type LinkDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    defaultValues: FormValues;
    onSubmit: (values: FormValues) => void;
};

function LinkDialog({
    open,
    onOpenChange,
    defaultValues,
    onSubmit,
}: LinkDialogProps) {
    return (
        <ResponsiveModal open={open} onOpenChange={onOpenChange} mobile="page">
            <ResponsiveModalContent className="md:max-w-md" title="Посилання">
                <LinkDialogForm
                    key={open ? 'open' : 'closed'}
                    defaultValues={defaultValues}
                    onSubmit={onSubmit}
                    onClose={() => onOpenChange(false)}
                />
            </ResponsiveModalContent>
        </ResponsiveModal>
    );
}

const linkDialogRegistry = new WeakMap<object, () => void>();

export function getLinkDialog(editor: object): (() => void) | undefined {
    return linkDialogRegistry.get(editor);
}

export function LinkDialogProvider({
    children,
}: {
    children?: React.ReactNode;
}) {
    const editor = useEditorRef();
    const dialog = useLinkDialog(editor);

    React.useEffect(() => {
        linkDialogRegistry.set(editor, dialog.openDialog);

        return () => {
            linkDialogRegistry.delete(editor);
        };
    }, [editor, dialog.openDialog]);

    return (
        <>
            {children}
            <LinkDialog
                open={dialog.open}
                onOpenChange={dialog.onOpenChange}
                defaultValues={dialog.defaultValues}
                onSubmit={dialog.onSubmit}
            />
        </>
    );
}
