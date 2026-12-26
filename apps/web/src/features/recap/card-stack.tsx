import { GalleryHorizontalEnd } from 'lucide-react';

import { DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/utils/cn';
import { Link } from '@/utils/navigation';

import { CardCover } from './stitches';

export default function CardStack({ story }: { story?: string }) {
    const className =
        'group relative flex h-[min(7.5rem,43cqw)] w-[52%] max-w-48 shrink-0 items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring md:max-lg:h-[min(10.75rem,60cqw)] md:max-lg:w-full md:max-lg:max-w-72';
    const covers = ['summary', 'year', 'scores'].map((key) => (
        <span
            key={key}
            aria-hidden
            className={cn(
                'pointer-events-none absolute aspect-9/16 h-[82%] overflow-hidden rounded-(--base-radius) bg-black shadow-lg ring-1 ring-white/20 motion-safe:transition-transform motion-safe:duration-300',
                key === 'summary' &&
                    'z-10 h-[94%] text-violet-400 motion-safe:group-hover:-translate-y-1.5',
                key === 'year' &&
                    '-translate-x-[62%] -rotate-12 text-pink-400 motion-safe:group-hover:-translate-x-[72%]',
                key === 'scores' &&
                    'aspect-4/5 translate-x-[35%] rotate-12 text-blue-400 motion-safe:group-hover:translate-x-[42%]',
            )}
        >
            <CardCover front={key === 'summary'} />
        </span>
    ));
    if (story)
        return (
            <Link
                to={story}
                aria-label="Переглянути підсумки"
                className={className}
            >
                {covers}
            </Link>
        );
    return (
        <DialogTrigger
            aria-label="Відкрити картки підсумків"
            className={className}
        >
            {covers}
            <span className="absolute bottom-0 z-20 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/85 px-2 py-1 font-medium text-white text-xs backdrop-blur">
                <GalleryHorizontalEnd aria-hidden className="size-3.5" />
                Картки
            </span>
        </DialogTrigger>
    );
}
