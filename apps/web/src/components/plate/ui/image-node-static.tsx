import { useState } from 'react';

import type { SlateElementProps } from 'platejs/static';
import { SlateElement } from 'platejs/static';
import { PhotoView } from 'react-photo-view';

import DeletedImagePlaceholder from '@/components/deleted-image-placeholder';
import Image from '@/components/ui/image';
import { cn } from '@/utils/cn';
import { getImageUrl } from '@/utils/imgproxy';

import { useShowDeletedImages } from '../editor/deleted-images-context';
import type { TImageElement } from '../editor/plugins/image-kit';

export type ImageElementStaticProps = SlateElementProps<TImageElement> & {
    className?: string;
};

export function ImageElementStatic({
    className,
    element,
    ...props
}: ImageElementStaticProps) {
    const url = element.url ?? '';
    const showDeleted = useShowDeletedImages();
    const [failed, setFailed] = useState(false);

    if (showDeleted && failed) {
        return (
            <SlateElement
                as="picture"
                {...props}
                element={element}
                className="image-group-item relative"
            >
                <DeletedImagePlaceholder className="rounded-none border-0" />
            </SlateElement>
        );
    }

    return (
        <SlateElement
            as="picture"
            {...props}
            element={element}
            className="image-group-item relative"
        >
            <PhotoView src={getImageUrl(url)}>
                <Image
                    unoptimized
                    alt="image"
                    className={cn(className, 'image-item object-cover')}
                    src={url}
                    onFailed={() => setFailed(true)}
                />
            </PhotoView>
        </SlateElement>
    );
}
