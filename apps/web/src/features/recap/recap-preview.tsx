import { useQuery } from '@tanstack/react-query';
import { ArrowRight, LockKeyhole } from 'lucide-react';

import { SURFACE_CLASS_NAME } from '@/components/ui/surface';
import { useSession } from '@/services/session';
import { cn } from '@/utils/cn';
import { Link } from '@/utils/navigation';

import { recapPrivacyOptions } from './queries';
import { StitchBand, StitchedYear } from './stitches';

type Props = { username: string; placement: 'home' | 'profile' };

export default function RecapPreview({ username, placement }: Props) {
    const { user } = useSession();
    const { data, isError } = useQuery(recapPrivacyOptions(username));
    const owner = user?.username.toLowerCase() === username.toLowerCase();
    if (!data || isError || (!owner && (data.private || placement === 'home')))
        return null;

    return (
        <Link
            to={`/recap/2026/${username}`}
            className={cn(
                SURFACE_CLASS_NAME,
                placement === 'profile' && 'col-span-full',
                'group surface flex min-h-13 w-full min-w-0 items-center gap-3 overflow-hidden px-4 py-3 backdrop-blur transition-colors hover:border-primary-foreground/40 focus-visible:ring-2 focus-visible:ring-ring',
            )}
        >
            <StitchedYear className="w-20 shrink-0" />
            <span className="sr-only">2026</span>
            <span className="font-semibold text-sm">
                {owner ? 'Твої підсумки' : 'Підсумки року'}
            </span>
            {data.private && (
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
