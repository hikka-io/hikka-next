import type { FC } from 'react';

import { Button, type ButtonProps } from '@/components/ui/button';
import { Link, useCurrentUrl } from '@/utils/navigation';

type Props = ButtonProps & {
    /** Id of the section to return to after logging in. */
    returnTo?: string;
};

const LoginButton: FC<Props> = ({ returnTo, ...props }) => {
    const currentUrl = useCurrentUrl();

    return (
        <Button
            size="md"
            variant="ghost"
            {...props}
            render={
                <Link
                    to="/login"
                    search={{
                        callbackUrl: returnTo
                            ? `${currentUrl}#${returnTo}`
                            : currentUrl,
                    }}
                />
            }
        >
            Увійти
        </Button>
    );
};

export default LoginButton;
