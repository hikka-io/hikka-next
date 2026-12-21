import { type FC, type KeyboardEvent, useId, useRef, useState } from 'react';

import { Input, type InputProps } from '@/components/ui/input';
import { Popover, PopoverContent } from '@/components/ui/popover';
import { cn } from '@/utils/cn';

type Props = Omit<InputProps, 'value' | 'onChange' | 'onSelect'> & {
    value: string;
    suggestions?: string[];
    onChange: (value: string) => void;
};

const getOptions = (value: string, suggestions: string[]) => {
    const query = value.trim().toLowerCase();

    // The whole list is shown to replace a value which is already picked
    if (suggestions.some((item) => item.toLowerCase() === query)) {
        return suggestions;
    }

    return suggestions.filter((item) => item.toLowerCase().includes(query));
};

/** Freeform input with a list of hints. */
const SuggestInput: FC<Props> = ({
    value,
    suggestions = [],
    onChange,
    ...props
}) => {
    const listId = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);

    const options = getOptions(value, suggestions);
    const isOpen = open && options.length > 0;

    const show = () => {
        setActive(-1);
        setOpen(true);
    };

    const pick = (option: string) => {
        onChange(option);
        setOpen(false);
    };

    const move = (step: number) => {
        if (!isOpen) {
            show();
            return;
        }

        setActive((index) =>
            Math.min(Math.max(index + step, 0), options.length - 1),
        );
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault();
                move(1);
                break;
            case 'ArrowUp':
                event.preventDefault();
                move(-1);
                break;
            case 'Enter':
                // Enter must not submit the whole edit
                event.preventDefault();
                if (isOpen && options[active]) pick(options[active]);
                break;
            case 'Escape':
                if (isOpen) {
                    event.preventDefault();
                    event.stopPropagation();
                    setOpen(false);
                }
                break;
        }
    };

    return (
        <Popover
            open={isOpen}
            onOpenChange={(nextOpen, { reason }) => {
                // The input is outside of the list, it closes the list on blur
                if (reason === 'outside-press') return;

                setOpen(nextOpen);
            }}
        >
            <Input
                {...props}
                ref={inputRef}
                type="text"
                role="combobox"
                autoComplete="off"
                aria-expanded={isOpen}
                aria-controls={isOpen ? listId : undefined}
                aria-activedescendant={
                    isOpen && active >= 0 ? `${listId}-${active}` : undefined
                }
                value={value}
                onChange={(event) => {
                    onChange(event.target.value);
                    show();
                }}
                onFocus={show}
                onClick={show}
                onBlur={() => setOpen(false)}
                onKeyDown={handleKeyDown}
            />
            <PopoverContent
                id={listId}
                role="listbox"
                align="start"
                anchor={inputRef}
                className="max-h-60 w-56 gap-0 overflow-y-auto p-1"
                initialFocus={false}
                finalFocus={false}
            >
                {options.map((option, index) => (
                    <button
                        key={option}
                        id={`${listId}-${index}`}
                        type="button"
                        role="option"
                        aria-selected={option === value}
                        tabIndex={-1}
                        className={cn(
                            'cursor-pointer rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground',
                            index === active &&
                                'bg-accent text-accent-foreground',
                        )}
                        // Keeps the focus in the input
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => pick(option)}
                    >
                        {option}
                    </button>
                ))}
            </PopoverContent>
        </Popover>
    );
};

export default SuggestInput;
