import type { FC } from 'react';

import { Check, type LucideIcon, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';

export type PaletteItem = {
    title: string;
    icon: LucideIcon;
    /** Already in the preview, the click only leads to it. */
    added?: boolean;
    disabled?: boolean;
    onClick: () => void;
};

export type PaletteGroup = {
    title: string;
    items: PaletteItem[];
};

type Props = {
    groups: PaletteGroup[];
};

/** Blocks which can be added to the character. */
const BlockPalette: FC<Props> = ({ groups }) => (
    <div data-block-palette className="flex flex-col gap-4">
        {groups.map((group) => (
            <div key={group.title} className="flex flex-col gap-1">
                <span className="px-2 font-medium text-muted-foreground text-xs">
                    {group.title}
                </span>
                {group.items.map((item) => {
                    const Icon = item.icon;
                    const StateIcon = item.added ? Check : Plus;

                    return (
                        <Button
                            key={item.title}
                            size="sm"
                            variant="ghost"
                            className="w-full justify-start font-normal"
                            aria-label={
                                item.added
                                    ? `${item.title}: вже додано, перейти`
                                    : `Додати: ${item.title}`
                            }
                            data-added={item.added}
                            disabled={item.disabled}
                            onClick={item.onClick}
                        >
                            <Icon className="size-4 shrink-0 text-muted-foreground" />
                            <span className="min-w-0 flex-1 truncate text-left">
                                {item.title}
                            </span>
                            <StateIcon
                                className={
                                    item.added
                                        ? 'size-4 shrink-0 text-success-foreground'
                                        : 'size-4 shrink-0 text-muted-foreground'
                                }
                            />
                        </Button>
                    );
                })}
            </div>
        ))}
    </div>
);

export default BlockPalette;
