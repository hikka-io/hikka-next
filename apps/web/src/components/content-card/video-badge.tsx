import { Play } from 'lucide-react';

const VideoBadge = () => (
    <div
        data-video-badge
        className="pointer-events-none absolute right-2 bottom-2 flex size-8 items-center justify-center rounded-full bg-black/60 text-white"
    >
        <Play className="size-4 fill-current" />
    </div>
);

export default VideoBadge;
