import { useRef, useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import AvatarEditor from 'react-avatar-editor';
import { toast } from 'sonner';

import {
    UploadTypeEnum,
    uploadImageMutation as uploadImageMutation_,
} from '@hikka/api';

import MaterialSymbolsZoomInRounded from '@/components/icons/material-symbols/MaterialSymbolsZoomInRounded';
import MaterialSymbolsZoomOutRounded from '@/components/icons/material-symbols/MaterialSymbolsZoomOutRounded';
import { Button } from '@/components/ui/button';
import { ResponsiveModalFooter } from '@/components/ui/responsive-modal';
import { Slider } from '@/components/ui/slider';
import Spinner from '@/components/ui/spinner';
import { invalidateSession } from '@/utils/api/invalidate-content-state';
import { MUTATION_META_SKIP_ERROR_TOAST } from '@/utils/api/mutation-meta';
import { cn } from '@/utils/cn';
import { getImage } from '@/utils/image';
import { useRouter } from '@/utils/navigation';

type Props = {
    file?: File;
    type: UploadTypeEnum;
    onClose?: () => void;
    /** Image is used by the caller, user profile is not changed. */
    onUploaded?: (url: string) => void;
};

const CROP_PARAMS = {
    cover: {
        width: 1500,
        height: 500,
        border: [50, 300],
    },
    avatar: {
        width: 400,
        height: 400,
        border: 50,
    },
    // Poster ratio of the character cover
    character_image: {
        width: 560,
        height: 800,
        border: [50, 30],
    },
};

const CropEditorModal = ({ file, type, onClose, onUploaded }: Props) => {
    const router = useRouter();
    const queryClient = useQueryClient();

    const editor = useRef<AvatarEditor>(null);
    const [scale, setScale] = useState<number>(100);

    const uploadImageMutation = useMutation({
        ...uploadImageMutation_(),
        meta: MUTATION_META_SKIP_ERROR_TOAST,
        onSuccess: (data) => {
            if (onUploaded) {
                onUploaded(data.url);
                return;
            }

            const successMessage =
                type === UploadTypeEnum.AVATAR
                    ? 'Ви успішно оновили свій аватар.'
                    : 'Ви успішно оновили свою обкладинку.';

            toast.success(successMessage);
        },
        onError: (error) => {
            toast.error(
                (error as unknown as Error)?.message ??
                    'Не вдалося завантажити зображення. Спробуйте ще раз.',
            );
        },
        onSettled: () => {
            if (!onUploaded) {
                invalidateSession(queryClient);
                router.refresh();
            }

            onClose?.();
        },
    });

    const handleImage = async (canvas: HTMLCanvasElement) => {
        const file = await getImage({ canvas });

        uploadImageMutation.mutate({
            path: { upload_type: type },
            body: { file },
        });
    };

    return (
        <>
            {/* Centred with auto margins, not justify-center, which puts
                overflow out of reach once the crop area is taller than the box. */}
            <div className="-m-4 flex flex-1 flex-col overflow-y-auto p-4">
                <div className="my-auto flex w-full flex-col gap-4">
                    <div className="relative grid h-auto w-full place-content-center text-center">
                        <AvatarEditor
                            ref={editor}
                            className={cn(
                                'm-auto! h-auto! w-full!',
                                'rounded',
                                uploadImageMutation.isPending &&
                                    'pointer-events-none',
                            )}
                            image={file!}
                            {...CROP_PARAMS[type as keyof typeof CROP_PARAMS]}
                            color={[0, 0, 0, 0.7]}
                            scale={scale / 100}
                            rotate={0}
                        />
                    </div>
                    <div className="flex items-center gap-4">
                        <MaterialSymbolsZoomOutRounded className="text-muted-foreground" />
                        <Slider
                            disabled={uploadImageMutation.isPending}
                            onValueChange={(value) =>
                                setScale(value[0] as number)
                            }
                            min={100}
                            max={130}
                            value={[scale]}
                        />
                        <MaterialSymbolsZoomInRounded className="text-muted-foreground" />
                    </div>
                </div>
            </div>
            <ResponsiveModalFooter>
                <Button
                    size="md"
                    disabled={uploadImageMutation.isPending}
                    onClick={() =>
                        handleImage(editor.current!.getImageScaledToCanvas())
                    }
                >
                    {uploadImageMutation.isPending && <Spinner />}
                    Зберегти
                </Button>
            </ResponsiveModalFooter>
        </>
    );
};

export default CropEditorModal;
