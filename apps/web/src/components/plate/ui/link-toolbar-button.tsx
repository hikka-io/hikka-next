import { Link } from 'lucide-react';
import { useEditorRef } from 'platejs/react';

import { getLinkDialog } from './link-dialog';
import { ToolbarButton } from './toolbar';

export function LinkToolbarButton() {
    const editor = useEditorRef();

    // Clicking in the dialog dismisses the floating toolbar, so the editor owns it.
    return (
        <ToolbarButton
            onClick={() => getLinkDialog(editor)?.()}
            data-plate-focus
            aria-label="Посилання"
            tooltip="Посилання"
        >
            <Link />
        </ToolbarButton>
    );
}
