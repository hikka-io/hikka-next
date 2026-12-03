import { useCallback, useState } from 'react';

import type { Operations } from '@unpic/core/base';
import {
    Image as UnpicImage,
    type ImageProps as UnpicImageProps,
} from '@unpic/react/base';

import { cn } from '@/utils/cn';
import { imgproxyTransformer, type ResizeMode } from '@/utils/imgproxy';

type Props = Omit<UnpicImageProps<Operations, undefined>, 'transformer'> & {
    transitionDisabled?: boolean;
    unoptimized?: boolean;
    resize?: ResizeMode;
    /** The file could not be loaded, e.g. it was deleted. */
    onFailed?: () => void;
};

const Image = ({
    alt,
    className,
    transitionDisabled,
    background,
    unoptimized,
    resize,
    src,
    onLoad,
    onError,
    onFailed,
    ...props
}: Props) => {
    const [loaded, setLoaded] = useState(false);

    const handleRef = useCallback(
        (img: HTMLImageElement | null) => {
            if (!img?.complete) {
                return;
            }

            // The image may fail before the page is hydrated
            if (img.naturalWidth === 0) {
                onFailed?.();
                return;
            }

            setLoaded(true);
        },
        [onFailed],
    );

    const handleError = useCallback(
        (e: React.SyntheticEvent<HTMLImageElement>) => {
            onFailed?.();
            onError?.(e);
        },
        [onFailed, onError],
    );

    const handleLoad = useCallback(
        (e: React.SyntheticEvent<HTMLImageElement>) => {
            setLoaded(true);
            onLoad?.(e);
        },
        [onLoad],
    );

    const resolvedClassName = cn(
        'text-transparent',
        !transitionDisabled &&
            (loaded ? 'animate-[fade-in_0.2s_ease-in-out]' : 'opacity-0'),
        className,
    );

    const imageProps = {
        ...props,
        ref: handleRef,
        src,
        onLoad: handleLoad,
        onError: handleError,
        transformer: (str, operations) =>
            imgproxyTransformer(str, operations, unoptimized, resize),
        className: resolvedClassName,
        background: background ?? 'var(--muted)',
        alt: alt ?? '',
    } as UnpicImageProps<Operations, undefined>;

    return <UnpicImage {...imageProps} />;
};

export default Image;
