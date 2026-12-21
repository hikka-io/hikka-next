import type { FC, ReactNode } from 'react';

import { X } from 'lucide-react';

import { Button } from '@/components/ui/button';

type Props = {
    id: string;
    title: string;
    error?: string;
    onRemove?: () => void;
    children: ReactNode;
};

/** Titled part of the preview. */
const BlockSection: FC<Props> = ({ id, title, error, onRemove, children }) => (
    <section
        data-editor-block={id}
        className="flex min-w-0 flex-col gap-3 border-border border-t pt-6"
    >
        <div className="flex items-center justify-between gap-2">
            <h5>{title}</h5>
            {onRemove && (
                <Button
                    size="icon-xs"
                    variant="ghost"
                    className="text-muted-foreground"
                    aria-label={`Прибрати блок «${title}»`}
                    onClick={onRemove}
                >
                    <X className="size-4" />
                </Button>
            )}
        </div>
        {children}
        {error && (
            <p role="alert" className="text-destructive-foreground text-sm">
                {error}
            </p>
        )}
    </section>
);

export default BlockSection;
