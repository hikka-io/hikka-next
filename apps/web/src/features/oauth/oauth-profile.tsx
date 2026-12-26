import type { FC } from 'react';

import { Button } from '@/components/ui/button';
import Card from '@/components/ui/card';
import { Header, HeaderTitle } from '@/components/ui/header';
import UserAvatar from '@/components/user-avatar';
import { useSession } from '@/services/session';
import { useCurrentUrl } from '@/utils/navigation';

import OAuthAuthNeeded from './oauth-auth-needed';

type Props = {};

const OAuthProfile: FC<Props> = () => {
    const { user } = useSession();
    const currentUrl = useCurrentUrl();

    const logout = () => {
        window.location.href = `/auth/logout?callbackUrl=${encodeURIComponent(currentUrl)}`;
    };

    if (!user) return <OAuthAuthNeeded />;

    return (
        <Card className="w-full flex-row items-center justify-between">
            <div className="flex items-center gap-4">
                <UserAvatar user={user} size="lg" />
                <div className="flex flex-col">
                    <Header>
                        <HeaderTitle truncate>{user?.username}</HeaderTitle>
                    </Header>
                    <p className="text-muted-foreground text-sm">
                        Ваш обліковий запис
                    </p>
                </div>
            </div>
            <Button size="md" variant="destructive" onClick={logout}>
                Вийти
            </Button>
        </Card>
    );
};

export default OAuthProfile;
