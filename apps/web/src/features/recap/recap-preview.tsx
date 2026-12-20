import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/services/session';

import ProfileBanner from './profile-banner';
import { recapPrivacyOptions } from './queries';
import RecapLink from './recap-link';
import { useRecapSeen } from './use-recap-seen';

type Props = { username: string; placement: 'home' | 'profile' };

export default function RecapPreview({ username, placement }: Props) {
    const { user, isLoading } = useSession();
    const { data, isError } = useQuery(recapPrivacyOptions(username));
    const owner = user?.username.toLowerCase() === username.toLowerCase();
    const seen = useRecapSeen(
        owner && placement === 'profile' ? user.reference : undefined,
    );
    if (isLoading || isError || typeof data?.private !== 'boolean') return null;

    if (placement === 'home' || data.private || (owner && !seen))
        return owner ? (
            <RecapLink
                username={username}
                hiddenDigest={data.private}
                className={
                    placement === 'profile' ? 'order-2 lg:order-0' : undefined
                }
            />
        ) : null;

    return <ProfileBanner key={username} username={username} owner={owner} />;
}
