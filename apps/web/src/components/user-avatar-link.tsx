import { type ComponentProps, type FC, useSyncExternalStore } from 'react';

import type { UserResponse } from '@hikka/api';
import { hasPublicRecap, recapPath } from '@hikka/core';

import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import UserAvatar from '@/components/user-avatar';
import { Link } from '@/utils/navigation';
import { isRecapOpened, subscribeRecapOpened } from '@/utils/recap-opened';

type Props = Pick<ComponentProps<typeof UserAvatar>, 'size' | 'className'> & {
    user?: Pick<UserResponse, 'username' | 'avatar'> &
        Partial<Pick<UserResponse, 'flags'>>;
    /** For authors of posts: a public recap adds a ring and the avatar opens it. */
    story?: boolean;
};

const UserAvatarLink: FC<Props> = ({ user, story, ...props }) => {
    const username = user?.username ?? '';
    const hasStory = !!story && !!username && hasPublicRecap(user);
    const opened = useSyncExternalStore(
        subscribeRecapOpened,
        () => hasStory && isRecapOpened(username),
        () => false,
    );
    const label = `Підсумки 2026 · @${username}${opened ? ', вже відкрито' : ''}`;

    const link = (
        <Link
            to={hasStory ? recapPath(username) : `/u/${username}`}
            aria-label={hasStory ? label : username}
            className="h-fit shrink-0 rounded-md"
        >
            <UserAvatar
                user={user}
                ring={hasStory ? (opened ? 'seen' : 'new') : undefined}
                {...props}
            />
        </Link>
    );
    if (!hasStory) return link;

    return (
        <Tooltip>
            <TooltipTrigger render={link} />
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    );
};

export default UserAvatarLink;
