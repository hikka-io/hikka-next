import type { FC } from 'react';

import { ImageOff } from 'lucide-react';

import { cn } from '@/utils/cn';

type Props = {
    className?: string;
};

/** Takes the place of an uploaded image that was deleted. */
const DeletedImagePlaceholder: FC<Props> = ({ className }) => (
    <div
        data-deleted-image
        className={cn(
            'flex size-full flex-col items-center justify-center gap-1 rounded-md border border-dashed bg-muted p-2 text-center text-muted-foreground text-xs',
            className,
        )}
    >
        <ImageOff className="size-5 shrink-0" />
        <span>Зображення видалено</span>
    </div>
);

export default DeletedImagePlaceholder;
