import { Skeleton } from '@/components/ui/skeleton';

export function CardSkeleton() {
    return (
        <Skeleton
            aria-hidden
            className="recap-card-skeleton absolute inset-0 flex flex-col justify-between rounded-none bg-zinc-950 p-[8%] motion-reduce:animate-none"
        >
            <div className="flex h-[4%] justify-between">
                <span className="w-1/4 rounded-sm bg-white/25" />
                <span className="w-1/6 rounded-sm bg-white/15" />
            </div>
            <span className="aspect-square w-1/3 self-center rounded-lg bg-white/10" />
            <div className="flex h-[11%] flex-col items-center justify-between">
                <span className="h-2/5 w-4/5 rounded-sm bg-white/20" />
                <span className="h-1/4 w-1/2 rounded-sm bg-white/10" />
            </div>
            <div className="grid h-[24%] grid-cols-2 gap-[15%]">
                <span className="rounded bg-white/10" />
                <span className="rounded bg-white/10" />
                <span className="rounded bg-white/10" />
                <span className="rounded bg-white/10" />
            </div>
            <span className="h-[3%] w-1/3 rounded-sm bg-white/15" />
        </Skeleton>
    );
}

export default function GallerySkeleton() {
    return (
        <div role="status" className="recap-gallery">
            <span className="sr-only">Завантаження карток…</span>
            <div className="flex h-10 justify-end pr-17">
                <Skeleton className="h-10 w-32 bg-white/10 motion-reduce:animate-none" />
            </div>
            <div className="recap-gallery-stage">
                <div className="recap-slide" data-active="true">
                    <CardSkeleton />
                </div>
            </div>
            <div className="flex h-10 items-center justify-center">
                <Skeleton className="h-4 w-32 bg-white/15 motion-reduce:animate-none" />
            </div>
        </div>
    );
}
