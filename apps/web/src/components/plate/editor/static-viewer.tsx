import { useMemo } from 'react';

import { MarkdownPlugin } from '@platejs/markdown';
import { type AnySlatePlugin, createSlateEditor, type Value } from 'platejs';

import { EditorStatic } from '@/components/plate/ui/editor-static';

import { StaticKit } from './static-kit';

type StaticEditorProps = {
    value?: string | Value;
    className?: string;
    /** Has to be the same array on every render. */
    extraPlugins?: AnySlatePlugin[];
};

export function StaticViewer({
    value,
    className,
    extraPlugins,
}: StaticEditorProps) {
    const editor = useMemo(() => {
        return createSlateEditor({
            nodeId: false,
            // Creating an editor removes the paragraph plugin from the array
            plugins: [...StaticKit, ...(extraPlugins ?? [])],
        });
    }, [extraPlugins]);

    const resolvedValue = useMemo(() => {
        if (typeof value === 'string') {
            return editor
                .getApi(MarkdownPlugin)
                .markdown.deserialize(value ?? '');
        }
        return value;
    }, [value, editor]);

    return (
        <EditorStatic
            variant="default"
            value={resolvedValue}
            editor={editor}
            className={className}
        />
    );
}
