import {
    type FC,
    type KeyboardEvent,
    type RefObject,
    useRef,
    useState,
} from 'react';

import { SearchIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { useRecentIconsStore } from '@/services/stores/recent-icons-store';
import { cn } from '@/utils/cn';
import type { DetailIcon } from '@/utils/constants/detail-icons';

type Props = {
    /** Icons by the names they are saved under. */
    icons: Record<string, DetailIcon>;
    value: string;
    /** Purpose of the icon, used by screen readers. */
    label: string;
    className?: string;
    onChange: (name: string) => void;
};

type GridRef = RefObject<HTMLDivElement | null>;

/** The list shows icons with labels, recent icons are shown without them. */
const LIST_COLUMNS = 3;
const RECENT_COLUMNS = 7;

/** How far each arrow moves the focus in a grid with these columns. */
const getStep = (key: string, columns: number) => {
    if (key === 'ArrowLeft') {
        return -1;
    }

    if (key === 'ArrowRight') {
        return 1;
    }

    if (key === 'ArrowUp') {
        return -columns;
    }

    if (key === 'ArrowDown') {
        return columns;
    }

    return 0;
};

/**
 * Fixed columns keep the width of the popup while the list is filtered.
 * Columns are narrower on phones, so the popup fits the screen.
 */
const LIST_GRID_CLASS_NAME =
    'grid grid-cols-[repeat(3,7rem)] gap-1 sm:grid-cols-[repeat(3,8.5rem)]';

const RECENT_GRID_CLASS_NAME = 'grid grid-cols-[repeat(7,2.25rem)] gap-1';

/** Width of three columns with the gaps between them. */
const GRID_WIDTH_CLASS_NAME = 'w-[21.5rem] sm:w-[26rem]';

const getButtons = (ref: GridRef) => {
    const buttons = ref.current?.querySelectorAll('button') ?? [];

    return Array.from(buttons);
};

/** Names of the icons whose label or name contains the search. */
const filterIcons = (icons: Record<string, DetailIcon>, search: string) => {
    const query = search.trim().toLowerCase();
    const names = Object.keys(icons);

    if (!query) {
        return names;
    }

    return names.filter((name) => {
        const label = icons[name].label.toLowerCase();

        return label.includes(query) || name.includes(query);
    });
};

type IconButtonProps = {
    item: DetailIcon;
    withLabel: boolean;
    isSelected: boolean;
    isFocusable: boolean;
    onClick: () => void;
};

const IconButton: FC<IconButtonProps> = ({
    item,
    withLabel,
    isSelected,
    isFocusable,
    onClick,
}) => {
    const Item = item.icon;
    let tabIndex = -1;

    if (isFocusable) {
        tabIndex = 0;
    }

    return (
        <button
            type="button"
            role="option"
            title={item.label}
            aria-label={item.label}
            aria-selected={isSelected}
            tabIndex={tabIndex}
            className={cn(
                'flex h-9 min-w-0 cursor-pointer items-center rounded-sm outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                withLabel && 'gap-2 px-2 text-left',
                !withLabel && 'justify-center',
                isSelected && 'bg-accent text-accent-foreground',
            )}
            onClick={onClick}
        >
            <Item className="size-5 shrink-0" />
            {withLabel && (
                <span
                    lang="uk"
                    className="line-clamp-2 min-w-0 hyphens-auto break-words text-muted-foreground text-xs leading-tight"
                >
                    {item.label}
                </span>
            )}
        </button>
    );
};

type IconGridProps = {
    gridRef: GridRef;
    icons: Record<string, DetailIcon>;
    names: string[];
    value: string;
    label: string;
    withLabels: boolean;
    className?: string;
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
    onPick: (name: string) => void;
};

const IconGrid: FC<IconGridProps> = ({
    gridRef,
    icons,
    names,
    value,
    label,
    withLabels,
    className,
    onKeyDown,
    onPick,
}) => {
    let gridClassName = RECENT_GRID_CLASS_NAME;

    if (withLabels) {
        gridClassName = LIST_GRID_CLASS_NAME;
    }

    // One button of the grid is reached with Tab, others with arrows
    let focusableName = names[0];

    if (names.includes(value)) {
        focusableName = value;
    }

    return (
        <div
            ref={gridRef}
            role="listbox"
            aria-label={label}
            className={cn(gridClassName, className)}
            onKeyDown={onKeyDown}
        >
            {names.map((name) => (
                <IconButton
                    key={name}
                    item={icons[name]}
                    withLabel={withLabels}
                    isSelected={name === value}
                    isFocusable={name === focusableName}
                    onClick={() => onPick(name)}
                />
            ))}
        </div>
    );
};

/** Button with the current icon, others are searched and picked in the popup. */
const IconPicker: FC<Props> = ({
    icons,
    value,
    label,
    className,
    onChange,
}) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const recentRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');

    const recentNames = useRecentIconsStore((state) => state.names);
    const addRecentIcon = useRecentIconsStore((state) => state.addIcon);

    const names = filterIcons(icons, search);
    const Icon = (icons[value] ?? icons[Object.keys(icons)[0]]).icon;

    // Recent icons are hidden while searching, the list shows the results
    let recent: string[] = [];

    if (!search.trim()) {
        recent = recentNames.filter((name) => name in icons);
    }

    const handleOpenChange = (isOpen: boolean) => {
        if (isOpen) {
            setSearch('');
        }

        setOpen(isOpen);
    };

    /** Focus goes to the search, the selected icon is scrolled into view. */
    const handleInitialFocus = () => {
        const index = names.indexOf(value);
        const selected = getButtons(listRef)[index];

        inputRef.current?.focus({ preventScroll: true });
        selected?.scrollIntoView({ block: 'nearest' });

        return false;
    };

    const pick = (name: string) => {
        addRecentIcon(name);
        onChange(name);
        setOpen(false);
    };

    /** Focuses a button of the grid: the selected one or the first. */
    const focusGrid = (ref: GridRef) => {
        const buttons = getButtons(ref);
        const focusable = buttons.find((button) => button.tabIndex === 0);
        const button = focusable ?? buttons[0];

        button?.focus();
    };

    const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault();

            if (names.length > 0) {
                pick(names[0]);
            }

            return;
        }

        if (event.key === 'ArrowDown') {
            event.preventDefault();

            if (recent.length > 0) {
                focusGrid(recentRef);
            } else {
                focusGrid(listRef);
            }
        }
    };

    /** Moves focus by arrows inside the grid and between the blocks. */
    const handleGridKeyDown = (
        event: KeyboardEvent<HTMLDivElement>,
        ref: GridRef,
    ) => {
        let columns = LIST_COLUMNS;

        if (ref === recentRef) {
            columns = RECENT_COLUMNS;
        }

        const step = getStep(event.key, columns);

        if (!step) {
            return;
        }

        event.preventDefault();

        const buttons = getButtons(ref);
        const index = buttons.indexOf(event.target as HTMLButtonElement);
        const next = buttons[index + step];

        if (next) {
            next.focus();
            return;
        }

        const isRecent = ref === recentRef;
        const isList = ref === listRef;

        if (event.key === 'ArrowUp' && isList && recent.length > 0) {
            focusGrid(recentRef);
            return;
        }

        if (event.key === 'ArrowUp') {
            inputRef.current?.focus();
            return;
        }

        if (event.key === 'ArrowDown' && isRecent) {
            focusGrid(listRef);
        }
    };

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger
                render={
                    <Button
                        size="icon-xs"
                        variant="ghost"
                        aria-label={label}
                        className={cn(
                            'shrink-0 text-muted-foreground',
                            className,
                        )}
                    />
                }
            >
                <Icon className="size-4" />
            </PopoverTrigger>
            <PopoverContent
                align="start"
                aria-label={label}
                className="flex w-auto flex-col gap-2 p-2"
                initialFocus={handleInitialFocus}
            >
                <div className="relative">
                    <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        ref={inputRef}
                        type="search"
                        value={search}
                        placeholder="Пошук іконки"
                        aria-label="Пошук іконки"
                        className="h-8 w-full pl-8 text-sm"
                        onChange={(event) => setSearch(event.target.value)}
                        onKeyDown={handleInputKeyDown}
                    />
                </div>

                {recent.length > 0 && (
                    <div
                        data-recent-icons
                        className="flex flex-col gap-1 border-b pb-2"
                    >
                        <span className="px-1 text-muted-foreground text-xs">
                            Нещодавні
                        </span>
                        <IconGrid
                            gridRef={recentRef}
                            withLabels={false}
                            icons={icons}
                            names={recent}
                            value={value}
                            label="Нещодавні іконки"
                            onKeyDown={(event) =>
                                handleGridKeyDown(event, recentRef)
                            }
                            onPick={pick}
                        />
                    </div>
                )}

                {/* Seven rows are visible, others are scrolled */}
                {names.length > 0 && (
                    <IconGrid
                        gridRef={listRef}
                        withLabels
                        icons={icons}
                        names={names}
                        value={value}
                        label={label}
                        className="max-h-69 overflow-y-auto overscroll-contain [scrollbar-gutter:stable]"
                        onKeyDown={(event) => handleGridKeyDown(event, listRef)}
                        onPick={pick}
                    />
                )}

                {/* Width of the list keeps the popup from shrinking */}
                {names.length === 0 && (
                    <p
                        className={cn(
                            GRID_WIDTH_CLASS_NAME,
                            'py-4 text-center text-muted-foreground text-sm',
                        )}
                    >
                        Нічого не знайдено
                    </p>
                )}
            </PopoverContent>
        </Popover>
    );
};

export default IconPicker;
