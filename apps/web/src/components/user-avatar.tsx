import type { ComponentProps, FC } from 'react';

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
    xs: { px: 20, box: 'size-5 rounded-sm text-[0.625rem]', inner: '' },
    sm: { px: 32, box: 'size-8 rounded-md text-xs', inner: '' },
    md: {
        px: 40,
        box: 'size-10 rounded-md text-sm',
        inner: 'rounded-[calc(var(--radius)-6px)]',
    },
    lg: {
        px: 48,
        box: 'size-12 rounded-lg text-base',
        inner: 'rounded-[calc(var(--radius)-4px)]',
    },
};

const RINGS = {
    new: 'bg-linear-45 from-[#f487b8] via-[#bd8af3] to-[#6595ef]',
    seen: 'bg-muted-foreground/40',
};

const UserAvatar: FC<Props> = ({
    user,
    size = 'md',
    ring,
    className,
    ...props
}) => {
    const { px, box, inner } = SIZES[size];

    return (
        <span
            data-slot="avatar"
            className={cn(
                'relative flex shrink-0 select-none',
                box,
                ring && 'p-1',
                className,
            )}
            {...props}
        >
            <span
                className={cn(
                    'flex size-full items-center justify-center overflow-hidden bg-muted font-medium text-muted-foreground uppercase',
                    ring ? inner : 'rounded-[inherit]',
                )}
            >
                {user?.avatar ? (
                    <Image
                        src={user.avatar}
                        alt=""
                        width={px}
                        height={px}
                        loading="lazy"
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
