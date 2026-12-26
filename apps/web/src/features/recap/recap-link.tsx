import { ArrowRight, LockKeyhole } from 'lucide-react';

import { SURFACE_CLASS_NAME } from '@/components/ui/surface';
import { cn } from '@/utils/cn';
import { Link } from '@/utils/navigation';

import { StitchBand, StitchedYear } from './stitches';

export default function RecapLink({
    username,
    hiddenDigest,
    className,
}: {
    username: string;
    hiddenDigest: boolean;
    className?: string;
}) {
    return (
        <Link
            to={`/recap/2026/${username}`}
            className={cn(
                SURFACE_CLASS_NAME,
                '@container group surface flex min-h-13 w-full min-w-0 items-center gap-2 self-start overflow-hidden px-3 py-3 backdrop-blur transition-colors hover:border-primary-foreground/40 focus-visible:ring-2 focus-visible:ring-ring',
                className,
            )}
        >
            <StitchedYear className="w-[min(5rem,26cqw)] shrink-0" />
            <span className="sr-only">2026</span>
            <span className="font-semibold text-sm">Твої підсумки</span>
            {hiddenDigest && (
                <span className="inline-flex items-center gap-2 text-muted-foreground text-sm">
                    <LockKeyhole aria-hidden className="size-4" />
                    <span className="sr-only">Лише для тебе</span>
                </span>
            )}
            <span className="relative min-w-0 flex-1 self-stretch">
                <StitchBand className="absolute top-1/2 -translate-y-1/2 opacity-55 transition-opacity group-hover:opacity-90" />
            </span>
            <ArrowRight
                aria-hidden
                className="size-4 shrink-0 transition-transform motion-safe:group-hover:translate-x-1"
            />
        </Link>
    );
}
