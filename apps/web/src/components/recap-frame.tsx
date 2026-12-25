import type { CSSProperties, FC, PropsWithChildren } from 'react';

import { cn } from '@/utils/cn';

type Props = PropsWithChildren<{
    className?: string;
    size?: 'sm' | 'lg';
}>;

const STITCH = `url("data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M2 2 8 8M2 8 8 2" stroke="#000" stroke-width="2.6" stroke-linecap="round"/></svg>',
)}")`;

const SIZES = {
    sm: { stitch: 4, gap: 2 },
    lg: { stitch: 8, gap: 4 },
};

function frameStyle(size: keyof typeof SIZES): CSSProperties {
    const { stitch, gap } = SIZES[size];
    return {
        inset: -(stitch + gap),
        padding: stitch,
        // `round` fits whole stitches to any avatar; the last two layers cut out the middle.
        maskImage: `${STITCH}, linear-gradient(#000 0 0), linear-gradient(#000 0 0)`,
        maskSize: `${stitch}px ${stitch}px, auto, auto`,
        maskRepeat: 'round, no-repeat, no-repeat',
        maskClip: 'border-box, content-box, border-box',
        maskOrigin: 'border-box',
        maskComposite: 'intersect, exclude, add',
    };
}

const RecapFrame: FC<Props> = ({ children, className, size = 'sm' }) => (
    <div className={cn('relative shrink-0', className)}>
        {children}
        <span
            aria-hidden
            data-slot="recap-frame"
            className="pointer-events-none absolute bg-linear-135 from-[#6595ef] via-[#bd8af3] to-[#f487b8]"
            style={frameStyle(size)}
        />
    </div>
);

export default RecapFrame;
