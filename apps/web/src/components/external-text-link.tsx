import type { FC } from 'react';

import { cn } from '@/utils/cn';
import { getUrlHost } from '@/utils/url';

type Props = {
    url: string;
    className?: string;
};

/** Link to another site, shown as the name of the site. */
const ExternalTextLink: FC<Props> = ({ url, className }) => (
    <a
        href={url}
        title={url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className={cn('break-words hover:underline', className)}
    >
        {getUrlHost(url)}
    </a>
);

export default ExternalTextLink;
