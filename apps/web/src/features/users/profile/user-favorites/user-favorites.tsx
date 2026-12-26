import { type FC, useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import {
    type FavouriteContentTypeEnum,
    serviceUserStatsOptions,
} from '@hikka/api';

import MaterialSymbolsStack from '@/components/icons/material-symbols/MaterialSymbolsStack';
import Block from '@/components/ui/block';
import { ChipTabs } from '@/components/ui/chip-tabs';
import EmptyState from '@/components/ui/empty-state';
import { Header, HeaderTitle } from '@/components/ui/header';
import { useSession } from '@/services/session';
import { useParams } from '@/utils/navigation';

import { userCustomizationOptions, userFavouritesTab } from '../../queries';
import { FAVORITE_OPTIONS } from './favorite-options';
import FavoriteSection from './favorite-section';
import FavoriteSkeleton from './favorite-skeleton';

type Props = {
    extended?: boolean;
    /** The tab from the URL; the extended page keeps its selection there. */
    type?: FavouriteContentTypeEnum;
};

const UserFavorites: FC<Props> = ({ extended, type }) => {
    const [selected, setSelected] = useState<FavouriteContentTypeEnum>();
    const params = useParams();
    const navigate = useNavigate();

    const { data: stats } = useQuery(
        serviceUserStatsOptions({
            path: { username: String(params.username) },
        }),
    );

    const { user: loggedUser } = useSession();
    const { data: customization, isPending: isPickPending } = useQuery(
        userCustomizationOptions(String(params.username), loggedUser?.username),
    );
    const chosen = type ?? selected;
    const content = chosen ?? userFavouritesTab(customization);
    // No tab opens until the pick is known, so its list is the only one requested.
    const isTabPending = !chosen && isPickPending;
    const isOwner =
        !!loggedUser?.username && loggedUser.username === params.username;

    const counts = stats?.favourites_count;
    const total = counts
        ? FAVORITE_OPTIONS.reduce(
              (sum, option) => sum + (counts[option.value] ?? 0),
              0,
          )
        : undefined;
    // Empty categories are dropped for visitors; the owner keeps every tab.
    const visibleOptions =
        counts && !isOwner
            ? FAVORITE_OPTIONS.filter(
                  (option) => (counts[option.value] ?? 0) > 0,
              )
            : FAVORITE_OPTIONS;
    const options = counts
        ? visibleOptions.map((option) => ({
              ...option,
              count: counts[option.value] ?? 0,
          }))
        : visibleOptions;
    // `content` may point at a dropped tab (deep link, or the owner's pick).
    const activeContent =
        options.find((option) => option.value === content)?.value ??
        options[0]?.value;

    const handleContentChange = (value: FavouriteContentTypeEnum) => {
        if (extended) {
            navigate({
                to: '.',
                search: { type: value },
                replace: true,
            });
        } else {
            setSelected(value);
        }
    };

    if (!activeContent) {
        if (!extended) return null;

        return (
            <Block id="user-favorites">
                <Header>
                    <HeaderTitle size="page">Улюблені</HeaderTitle>
                </Header>
                <EmptyState
                    bordered
                    icon={<MaterialSymbolsStack />}
                    title={<span>У списку пусто</span>}
                    description="Цей список оновиться після того, як сюди буде щось додано"
                />
            </Block>
        );
    }

    return (
        <Block id="user-favorites">
            <Header>
                <HeaderTitle
                    size={extended ? 'page' : 'section'}
                    to={
                        !extended
                            ? `/u/${params.username}/favorites`
                            : undefined
                    }
                    search={!extended ? { type: activeContent } : undefined}
                    count={!extended ? total : undefined}
                    countPending={!extended && !stats}
                >
                    Улюблені
                </HeaderTitle>
            </Header>
            <ChipTabs
                options={options}
                value={isTabPending ? null : activeContent}
                onValueChange={handleContentChange}
            />
            {isTabPending ? (
                <FavoriteSkeleton extended={extended} />
            ) : (
                <FavoriteSection
                    key={activeContent}
                    type={activeContent}
                    extended={extended}
                    total={counts?.[activeContent]}
                />
            )}
        </Block>
    );
};

export default UserFavorites;
