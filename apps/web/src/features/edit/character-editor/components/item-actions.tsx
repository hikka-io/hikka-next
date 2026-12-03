import type { FC } from 'react';

import { Eye, EyeOff, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

type Props = {
    /** What the buttons belong to, used by screen readers. */
    label: string;
    spoiler: boolean;
    spoilerLocked?: boolean;
    className?: string;
    onSpoilerChange: (spoiler: boolean) => void;
    onRemove: () => void;
};

const ItemActions: FC<Props> = ({
    label,
    spoiler,
    spoilerLocked,
    className,
    onSpoilerChange,
    onRemove,
}) => {
    const Icon = spoiler ? EyeOff : Eye;
    const title = spoilerLocked
        ? 'Завжди під спойлером'
        : spoiler
          ? 'Спойлер'
          : 'Не спойлер';

    return (
        <div className={cn('flex shrink-0 items-center', className)}>
            <Button
                size="icon-sm"
                variant={spoiler ? 'secondary' : 'ghost'}
                title={title}
                aria-label={`Спойлер: ${label}`}
                aria-pressed={spoiler}
                disabled={spoilerLocked}
                onClick={() => onSpoilerChange(!spoiler)}
            >
                <Icon className="size-4" />
            </Button>
            <Button
                size="icon-sm"
                variant="ghost"
                title="Видалити"
                aria-label={`Видалити: ${label}`}
                onClick={onRemove}
            >
                <Trash2 className="size-4" />
            </Button>
        </div>
    );
};

export default ItemActions;
