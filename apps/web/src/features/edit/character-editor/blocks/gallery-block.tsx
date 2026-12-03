import type { FC } from 'react';

import { arrayMove, rectSortingStrategy } from '@dnd-kit/sortable';

import { useFormContext } from '@/components/form/form-context';
import Spinner from '@/components/ui/spinner';

import type { CharacterMediaArgs } from '../../types';
import BlockSection from '../components/block-section';
import GalleryItem from '../components/gallery-item';
import SortableList from '../components/sortable-list';

type Props = {
    uploading: boolean;
};

const validate = (media: CharacterMediaArgs[] = []) =>
    media.some((item) => item.title.trim() === '')
        ? 'Кожне зображення та відео повинні мати назву'
        : undefined;

const GalleryBlock: FC<Props> = ({ uploading }) => {
    const form = useFormContext() as any;

    return (
        <form.Field
            name="media"
            validators={{
                onSubmit: ({ value }: { value?: CharacterMediaArgs[] }) =>
                    validate(value),
            }}
            children={(field: any) => {
                const media = (field.state.value as CharacterMediaArgs[]) ?? [];

                if (media.length === 0 && !uploading) return null;

                return (
                    <BlockSection
                        id="media"
                        title="Повʼязані медіа"
                        error={field.state.meta.errors[0]}
                    >
                        <SortableList
                            id="character-media"
                            items={media.map(({ url }) => url)}
                            strategy={rectSortingStrategy}
                            onMove={(from, to) =>
                                field.handleChange(arrayMove(media, from, to))
                            }
                        >
                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                                {media.map((item) => (
                                    <GalleryItem
                                        key={item.url}
                                        item={item}
                                        onChange={(changes) =>
                                            field.handleChange(
                                                media.map((entry) =>
                                                    entry.url === item.url
                                                        ? {
                                                              ...entry,
                                                              ...changes,
                                                          }
                                                        : entry,
                                                ),
                                            )
                                        }
                                        onRemove={() =>
                                            field.handleChange(
                                                media.filter(
                                                    ({ url }) =>
                                                        url !== item.url,
                                                ),
                                            )
                                        }
                                    />
                                ))}
                            </div>
                        </SortableList>
                        {uploading && <Spinner />}
                    </BlockSection>
                );
            }}
        />
    );
};

export default GalleryBlock;
