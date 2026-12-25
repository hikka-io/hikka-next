import type { FC } from 'react';

import type { UserResponse } from '@hikka/api';
import { hasPublicRecap, recapPath } from '@hikka/core';

import { HorizontalCardImage } from '@/components/horizontal-card';
import RecapFrame from '@/components/recap-frame';
import { cn } from '@/utils/cn';

type Props = {
    user?: Pick<UserResponse, 'username' | 'avatar'> &
        Partial<Pick<UserResponse, 'flags'>>;
    className?: string;
    imageClassName?: string;
};

/** A linked avatar. While the user's recap is public it is framed and opens the recap. */
const AuthorAvatar: FC<Props> = ({ user, className, imageClassName }) => {
    const recap = !!user?.username && hasPublicRecap(user);
    const avatar = (
        <HorizontalCardImage
            className={recap ? 'w-full' : className}
            image={user?.avatar}
            imageClassName={imageClassName}
            imageRatio={1}
            to={
                recap
                    ? recapPath(user.username as string)
                    : `/u/${user?.username}`
            }
        >
            {recap && (
                <span className="sr-only">Підсумки 2026 @{user.username}</span>
            )}
        </HorizontalCardImage>
    );

    if (!recap) return avatar;

    return <RecapFrame className={cn('w-12', className)}>{avatar}</RecapFrame>;
};

export default AuthorAvatar;
