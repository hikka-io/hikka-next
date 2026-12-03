import { type FC, type ReactNode, useState } from 'react';

import { Eye } from 'lucide-react';

type Props = {
    children: ReactNode;
};

/** Value hidden until it's clicked; hidden text is not rendered at all. */
const SpoilerText: FC<Props> = ({ children }) => {
    const [revealed, setRevealed] = useState(false);

    if (revealed) {
        return (
            <p className="select-auto break-words font-medium text-sm leading-tight">
                {children}
            </p>
        );
    }

    return (
        <button
            type="button"
            onClick={() => setRevealed(true)}
            className="surface-inset inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-full border border-border px-2.5 py-1 font-medium text-muted-foreground text-xs hover:text-foreground"
        >
            <Eye className="size-3.5" />
            Спойлер
        </button>
    );
};

export default SpoilerText;
