import { Fragment } from 'react';

import { EyeOff, Languages } from 'lucide-react';

import type { CharacterInfoResponse } from '@hikka/api';

import Card from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useTitle } from '@/features/auth/hooks/use-title';
import SpoilerText from '@/features/entities/characters/spoiler-text';
import { cn } from '@/utils/cn';

import CharacterDetail from './character-detail';
import DetailItem from './detail-item';
import SynonymsTrigger from './synonyms-trigger';

type Props = {
    className?: string;
    data: CharacterInfoResponse;
};

const CharacterDetails = ({ className, data }: Props) => {
    const title = useTitle(data);

    return (
        <Card className={cn('px-0', className)} id="character-details">
            <div className="flex flex-col gap-4 px-4">
                <DetailItem
                    icon={<Languages className="size-4" />}
                    title="Імʼя англ."
                    value={data.name_en}
                />
                <DetailItem
                    icon={<Languages className="size-4" />}
                    title="Імʼя оригіналу"
                    value={data.name_ja}
                />
            </div>

            {data.details.length > 0 && (
                <Fragment>
                    <Separator />
                    <div className="flex flex-col gap-4 px-4">
                        {data.details.map((detail) => (
                            <CharacterDetail key={detail.key} detail={detail} />
                        ))}
                    </div>
                </Fragment>
            )}

            {(data.synonyms.length > 0 || data.spoiler_names.length > 0) && (
                <Fragment>
                    <Separator />
                    <div className="flex flex-col gap-4 px-4">
                        {data.synonyms.length > 0 && (
                            <SynonymsTrigger
                                title={title}
                                synonyms={data.synonyms}
                            />
                        )}
                        {data.spoiler_names.length > 0 && (
                            <DetailItem
                                icon={<EyeOff className="size-4" />}
                                title="Імена-спойлери"
                            >
                                <SpoilerText>
                                    {data.spoiler_names.join(', ')}
                                </SpoilerText>
                            </DetailItem>
                        )}
                    </div>
                </Fragment>
            )}
        </Card>
    );
};

export default CharacterDetails;
