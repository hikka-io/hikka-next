import { createFileRoute } from '@tanstack/react-router';

import { recapPoster } from '@/utils/api/recap-poster';

export const Route = createFileRoute('/api/recap-poster')({
    server: { handlers: { GET: recapPoster } },
});
