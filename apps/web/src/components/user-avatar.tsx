import { type ComponentProps, type FC, useState } from 'react';

import type { UserResponse } from '@hikka/api';

import Image from '@/components/ui/image';
import { cn } from '@/utils/cn';

type Props = ComponentProps<'span'> & {
    user?: Partial<Pick<UserResponse, 'username' | 'avatar'>> | null;
    /** 20, 32, 40 or 48px. The corner radius follows the size. */
    size?: keyof typeof SIZES;
    /** A story ring, drawn inside the box so avatars with and without it line up. */
    ring?: 'new' | 'seen';
};

const SIZES = {
    xs: {
        px: 20,
        box: 'size-5 [--avatar-radius:var(--avatar-radius-xs)] text-[0.625rem]',
    },
    sm: {
        px: 32,
        box: 'size-8 [--avatar-radius:var(--avatar-radius-sm)] text-xs',
    },
    md: {
        px: 40,
        box: 'size-10 [--avatar-radius:var(--avatar-radius-md)] text-sm',
    },
    lg: {
        px: 48,
        box: 'size-12 [--avatar-radius:var(--avatar-radius-lg)] text-base',
    },
};

const RINGS = {
    new: 'bg-linear-45 from-[#e0559b] via-[#9c5ce6] to-[#4a7de0] dark:from-[#f487b8] dark:via-[#bd8af3] dark:to-[#6595ef]',
    seen: 'bg-muted-foreground/80 dark:bg-muted-foreground/60',
};

const UserAvatar: FC<Props> = ({
    user,
    size = 'md',
    ring,
    className,
    ...props
}) => {
    const { px, box } = SIZES[size];
    const [failed, setFailed] = useState<string>();
    const avatar = user?.avatar === failed ? undefined : user?.avatar;

    return (
        <span
            data-slot="avatar"
            className={cn(
                'relative flex shrink-0 select-none rounded-(--avatar-radius)',
                box,
                ring && 'p-1',
                className,
            )}
            {...props}
        >
            <span
                // A picture that failed before hydration fires no error event.
                ref={(frame) => {
                    const image = frame?.querySelector('img');
                    if (image?.complete && !image.naturalWidth)
                        setFailed(avatar);
                }}
                className={cn(
                    'flex size-full items-center justify-center overflow-hidden bg-muted font-medium text-muted-foreground uppercase',
                    ring
                        ? 'rounded-[max(var(--avatar-radius)-var(--spacing),var(--avatar-radius)/2)]'
                        : 'rounded-[inherit]',
                )}
            >
                {avatar ? (
                    <Image
                        src={avatar}
                        alt=""
                        width={px}
                        height={px}
                        loading="lazy"
                        onError={() => setFailed(avatar)}
                        className="size-full! max-h-full! max-w-full! object-cover"
                    />
                ) : (
                    user?.username?.[0]
                )}
            </span>
            {ring && (
                <span
                    aria-hidden
                    data-slot="avatar-ring"
                    data-seen={ring === 'seen' || undefined}
                    className={cn(
                        'mask-exclude pointer-events-none absolute inset-0 rounded-[inherit] p-0.5 [mask-clip:content-box,border-box] [mask-image:linear-gradient(#000_0_0),linear-gradient(#000_0_0)]',
                        RINGS[ring],
                    )}
                />
            )}
        </span>
    );
};

export default UserAvatar;
