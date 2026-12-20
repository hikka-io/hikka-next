import { useQuery } from '@tanstack/react-query';
import { ArrowRight, LockKeyhole } from 'lucide-react';

import { recapPrivacyOptions } from '@/features/recap/queries';
import { useSession } from '@/services/session';
import { Link } from '@/utils/navigation';

export default function UserRecap({ username }: { username: string }) {
    const { user } = useSession();
    const { data } = useQuery(recapPrivacyOptions(username));
    const owner = user?.username.toLowerCase() === username.toLowerCase();
    if (!data || (data.private && !owner)) return null;

    return (
        <Link
            to={`/recap/2026/${username}`}
            className="group col-span-full flex items-center gap-3 rounded-lg border bg-card px-4 py-3 font-semibold text-foreground transition-colors hover:bg-secondary sm:gap-4 sm:px-5"
        >
            <svg
                aria-hidden
                viewBox="0 0 56 32"
                className="w-14 shrink-0"
                fill="none"
                strokeWidth="2.4"
                strokeLinecap="round"
            >
                {[0, 1, 2, 3, 4].map((i) => (
                    <g
                        key={i}
                        transform={`translate(${4 + 12 * i} 16)`}
                        className={
                            i === 2
                                ? 'stroke-primary-foreground'
                                : i % 2
                                  ? 'stroke-violet-400'
                                  : 'stroke-info-foreground'
                        }
                    >
                        <path
                            opacity=".62"
                            d={
                                i === 2
                                    ? 'M-3 3L3 -3 M-3 -8L3 -14 M-3 14L3 8'
                                    : 'M-3 3L3 -3'
                            }
                        />
                        <path
                            d={
                                i === 2
                                    ? 'M-3 -3L3 3 M-3 -14L3 -8 M-3 8L3 14'
                                    : 'M-3 -3L3 3'
                            }
                        />
                    </g>
                ))}
            </svg>
            <span>Підсумки 2026</span>
            {data.private && (
                <LockKeyhole
                    aria-label="Видно лише тобі"
                    className="size-4 text-muted-foreground"
                />
            )}
            <ArrowRight
                aria-hidden
                className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform motion-safe:group-hover:translate-x-1"
            />
        </Link>
    );
}
