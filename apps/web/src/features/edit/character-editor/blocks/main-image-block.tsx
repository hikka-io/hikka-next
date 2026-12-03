import { type FC, useRef, useState } from 'react';

import { ImageUp, Undo2 } from 'lucide-react';

import { UploadTypeEnum } from '@hikka/api';

import PosterCard from '@/components/content-card/poster-card';
import { useFormContext } from '@/components/form/form-context';
import { Button } from '@/components/ui/button';
import {
    ResponsiveModal,
    ResponsiveModalContent,
} from '@/components/ui/responsive-modal';
import CropEditorModal from '@/features/users/crop-editor-modal';

type Props = {
    /** Image from MyAnimeList, shown when there is no uploaded one. */
    originalImage: string | null;
};

/**
 * Main image of the character. An uploaded image is cropped to the poster
 * ratio, an empty value brings back the original image.
 */
const MainImageBlock: FC<Props> = ({ originalImage }) => {
    const form = useFormContext() as any;
    const inputRef = useRef<HTMLInputElement>(null);
    const [file, setFile] = useState<File | null>(null);

    return (
        <form.Field
            name="image"
            children={(field: any) => {
                const image = (field.state.value as string | null) ?? null;

                return (
                    <div
                        data-main-image
                        className="flex w-40 shrink-0 flex-col gap-2 self-center sm:self-start"
                    >
                        <PosterCard
                            image={image ?? originalImage ?? ''}
                            imagePreset="card"
                        />
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                className="flex-1"
                                onClick={() => inputRef.current?.click()}
                            >
                                <ImageUp />
                                Змінити
                            </Button>
                            {image && (
                                <Button
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label="Повернути оригінальне зображення"
                                    title="Повернути оригінальне зображення"
                                    onClick={() => field.handleChange(null)}
                                >
                                    <Undo2 />
                                </Button>
                            )}
                        </div>

                        <input
                            ref={inputRef}
                            type="file"
                            accept="image/*"
                            aria-label="Файл основного зображення"
                            className="hidden"
                            onChange={(event) => {
                                setFile(event.target.files?.[0] ?? null);
                                event.target.value = '';
                            }}
                        />

                        <ResponsiveModal
                            open={file !== null}
                            mobile="page"
                            onOpenChange={(open) => {
                                if (!open) setFile(null);
                            }}
                        >
                            <ResponsiveModalContent
                                className="md:max-w-lg!"
                                title="Основне зображення"
                            >
                                {file && (
                                    <CropEditorModal
                                        file={file}
                                        type={UploadTypeEnum.CHARACTER_IMAGE}
                                        onUploaded={(url) =>
                                            field.handleChange(url)
                                        }
                                        onClose={() => setFile(null)}
                                    />
                                )}
                            </ResponsiveModalContent>
                        </ResponsiveModal>
                    </div>
                );
            }}
        />
    );
};

export default MainImageBlock;
