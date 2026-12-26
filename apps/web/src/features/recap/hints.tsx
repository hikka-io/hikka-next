import {
    type ComponentProps,
    type PointerEvent,
    type RefObject,
    useId,
    useState,
} from 'react';

import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

type HintProps = Pick<
    ComponentProps<typeof TooltipTrigger>,
    | 'aria-label'
    | 'children'
    | 'className'
    | 'onKeyDown'
    | 'render'
    | 'style'
    | 'tabIndex'
> & {
    anchor?: RefObject<HTMLElement | null>;
    description: string;
    detail?: string;
    visible?: boolean;
};

const compact = 'max-w-[min(18rem,calc(100vw-2rem))] text-pretty';

export function RecapHint({
    anchor,
    description,
    detail,
    visible = true,
    render,
    ...trigger
}: HintProps) {
    const [open, setOpen] = useState(false);
    const id = useId();
    return (
        <Tooltip open={open} onOpenChange={setOpen} disabled={!visible}>
            <TooltipTrigger
                aria-label={detail ? undefined : description}
                {...trigger}
                render={render ?? <button type="button" disabled={!visible} />}
                aria-describedby={
                    open && (detail || trigger['aria-label']) ? id : undefined
                }
                delay={detail ? 250 : 0}
                closeOnClick={false}
                onClick={() => setOpen((current) => !current)}
            />
            <TooltipContent
                id={id}
                role="tooltip"
                anchor={anchor}
                sideOffset={anchor ? 14 : 8}
                className={
                    detail
                        ? 'w-72 max-w-[calc(100vw-2rem)] text-pretty p-3 text-sm leading-snug'
                        : compact
                }
            >
                {description}
                {detail && (
                    <p className="mt-1.5 text-xs leading-relaxed">{detail}</p>
                )}
            </TooltipContent>
        </Tooltip>
    );
}

// As in the profile heatmap, share one popup across hundreds of cells.
export function useCellHint() {
    const [anchor, setAnchor] = useState<Element | null>(null);
    const cell = (target: EventTarget | null) =>
        target instanceof Element ? target.closest('[data-hint]') : null;
    function show(target: EventTarget) {
        setAnchor(cell(target));
    }
    return {
        events: {
            onPointerOver(event: PointerEvent) {
                if (event.pointerType !== 'touch') show(event.target);
            },
            onPointerUp(event: PointerEvent) {
                if (event.pointerType === 'touch') show(event.target);
            },
            onPointerLeave(event: PointerEvent) {
                if (event.pointerType !== 'touch') setAnchor(null);
            },
        },
        tooltip: (
            <Tooltip
                open={!!anchor}
                onOpenChange={(open, { event }) => {
                    // The click that ends a tap counts as a press outside the popup.
                    if (!open && !cell(event.target)) setAnchor(null);
                }}
            >
                <TooltipContent
                    role="tooltip"
                    anchor={anchor}
                    sideOffset={8}
                    className={compact}
                >
                    {anchor?.getAttribute('data-hint')}
                </TooltipContent>
            </Tooltip>
        ),
    };
}
