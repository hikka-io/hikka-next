import { useState } from 'react';

import { toast } from 'sonner';

import { useFormContext } from '@/components/form/form-context';
import {
    UploadValidationError,
    uploadAttachmentImage,
} from '@/components/plate/editor/upload-image';
import { MAX_CHARACTER_IMAGES } from '@/utils/constants/character';

import type { CharacterMediaArgs } from '../../types';
import { getMediaUsage } from '../utils';

/** Uploads files and adds them to the gallery. */
export const useImageUpload = () => {
    const form = useFormContext() as any;
    const [uploading, setUploading] = useState(false);

    const getMedia = () =>
        (form.getFieldValue('media') as CharacterMediaArgs[]) ?? [];

    const upload = async (files: File[]) => {
        setUploading(true);

        for (const file of files) {
            const { images } = getMediaUsage(
                getMedia(),
                form.getFieldValue('article'),
            );

            if (images >= MAX_CHARACTER_IMAGES) {
                toast.error(`Максимум ${MAX_CHARACTER_IMAGES} зображень`);
                break;
            }

            try {
                const { url } = await uploadAttachmentImage(file);

                form.setFieldValue('media', [
                    ...getMedia(),
                    { url, title: '', spoiler: false },
                ]);
            } catch (error) {
                // Backend errors are shown by the global handler
                if (error instanceof UploadValidationError) {
                    toast.error(error.message);
                }
            }
        }

        setUploading(false);
    };

    return { upload, uploading };
};
