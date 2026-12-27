import { useRouter } from '@tanstack/react-router';

import { ContentTypeEnum, type FavouriteContentTypeEnum } from '@hikka/api';
import {
    NAME_LANGUAGE_OPTIONS,
    SECONDARY_TITLE_LANGUAGE_OPTIONS,
    type SecondaryTitleLanguage,
    TITLE_LANGUAGE_OPTIONS,
} from '@hikka/core';

import MaterialSymbolsComputerOutlineRounded from '@/components/icons/material-symbols/MaterialSymbolsComputerOutlineRounded';
import MaterialSymbolsNightlightOutlineRounded from '@/components/icons/material-symbols/MaterialSymbolsNightlightOutlineRounded';
import MaterialSymbolsSunnyOutlineRounded from '@/components/icons/material-symbols/MaterialSymbolsSunnyOutlineRounded';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectList,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { FAVORITE_OPTIONS } from '@/features/users';
import { useSessionUI, useUpdateSessionUI } from '@/services/session';
import { useTheme } from '@/services/theme-provider';
import { clearNsfwConsent } from '@/utils/cookies';

const GeneralSettings = () => {
    const { preferences } = useSessionUI();
    const { update } = useUpdateSessionUI();
    const router = useRouter();

    const { setTheme, theme } = useTheme();

    const handleChangeTitleLanguage = (value: string[]) =>
        update({
            preferences: {
                title_language: value[0] as
                    | 'title_ua'
                    | 'title_en'
                    | 'title_ja',
            },
        });

    const handleChangeSecondaryTitleLanguage = (value: string[]) =>
        update({
            preferences: {
                secondary_title_language: value[0] as SecondaryTitleLanguage,
            },
        });

    const handleChangeShowNsfw = async (value: boolean) => {
        update({ preferences: { show_nsfw: value } });
        if (!value) {
            await clearNsfwConsent();
            await router.invalidate();
        }
    };

    const handleChangeNameLanguage = (value: string[]) =>
        update({
            preferences: {
                name_language: value[0] as
                    | 'name_ua'
                    | 'name_en'
                    | 'name_native',
            },
        });

    const handleChangeFavouritesTab = (value: string[]) =>
        update({
            preferences: {
                favourites_tab: value[0] as FavouriteContentTypeEnum,
            },
        });

    return (
        <div className="flex w-full flex-col gap-6">
            <div className="flex w-full flex-col gap-2">
                <Label>Тема сайту</Label>
                <Select
                    value={[theme ?? 'dark']}
                    onValueChange={(value) =>
                        setTheme(value[0] as 'light' | 'dark' | 'system')
                    }
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Виберіть тему..." />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectList>
                            <SelectGroup>
                                <SelectItem value="dark">
                                    <div className="flex items-center gap-2">
                                        <MaterialSymbolsNightlightOutlineRounded className="text-[1.2rem]" />
                                        Темна тема
                                    </div>
                                </SelectItem>
                                <SelectItem value="light">
                                    <div className="flex items-center gap-2">
                                        <MaterialSymbolsSunnyOutlineRounded className="text-[1.2rem]" />
                                        Світла тема
                                    </div>
                                </SelectItem>
                                <SelectItem value="system">
                                    <div className="flex items-center gap-2">
                                        <MaterialSymbolsComputerOutlineRounded className="text-[1.2rem]" />
                                        Системна тема
                                    </div>
                                </SelectItem>
                            </SelectGroup>
                        </SelectList>
                    </SelectContent>
                </Select>
            </div>
            <div className="flex w-full flex-col gap-2">
                <Label>Мова назв контенту</Label>

                <Select
                    value={[preferences.title_language ?? 'title_ua']}
                    onValueChange={handleChangeTitleLanguage}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Виберіть мову..." />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectList>
                            <SelectGroup>
                                {TITLE_LANGUAGE_OPTIONS.map(
                                    ({ value, label }) => (
                                        <SelectItem key={value} value={value}>
                                            {label}
                                        </SelectItem>
                                    ),
                                )}
                            </SelectGroup>
                        </SelectList>
                    </SelectContent>
                </Select>
            </div>
            <div className="flex w-full flex-col gap-2">
                <Label>Мова другорядної назви</Label>

                <Select
                    value={[preferences.secondary_title_language ?? 'title_ja']}
                    onValueChange={handleChangeSecondaryTitleLanguage}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Виберіть мову..." />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectList>
                            <SelectGroup>
                                {SECONDARY_TITLE_LANGUAGE_OPTIONS.map(
                                    ({ value, label }) => (
                                        <SelectItem key={value} value={value}>
                                            {label}
                                        </SelectItem>
                                    ),
                                )}
                            </SelectGroup>
                        </SelectList>
                    </SelectContent>
                </Select>
            </div>
            <div className="flex w-full flex-col gap-2">
                <Label>Мова імен</Label>

                <Select
                    value={[preferences.name_language ?? 'name_ua']}
                    onValueChange={handleChangeNameLanguage}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Виберіть мову..." />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectList>
                            <SelectGroup>
                                {NAME_LANGUAGE_OPTIONS.map(
                                    ({ value, label }) => (
                                        <SelectItem key={value} value={value}>
                                            {label}
                                        </SelectItem>
                                    ),
                                )}
                            </SelectGroup>
                        </SelectList>
                    </SelectContent>
                </Select>
            </div>

            <div className="flex w-full flex-col gap-2">
                <div className="flex flex-col gap-1">
                    <Label>Вкладка улюблених за замовчуванням</Label>
                    <span className="text-muted-foreground text-xs">
                        Відкривається першою у вашому профілі для всіх
                        відвідувачів
                    </span>
                </div>

                <Select
                    value={[
                        preferences.favourites_tab ?? ContentTypeEnum.ANIME,
                    ]}
                    onValueChange={handleChangeFavouritesTab}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Виберіть вкладку..." />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectList>
                            <SelectGroup>
                                {FAVORITE_OPTIONS.map(
                                    ({ value, label, icon: Icon }) => (
                                        <SelectItem key={value} value={value}>
                                            <div className="flex items-center gap-2">
                                                {Icon && (
                                                    <Icon className="text-[1.2rem]" />
                                                )}
                                                {label}
                                            </div>
                                        </SelectItem>
                                    ),
                                )}
                            </SelectGroup>
                        </SelectList>
                    </SelectContent>
                </Select>
            </div>

            <div className="flex w-full flex-row items-center justify-between gap-2">
                <div className="flex flex-col gap-1">
                    <Label>Накладання градієнту</Label>
                    <span className="text-muted-foreground text-xs">
                        Накладати градієнт на обкладинку
                    </span>
                </div>

                <Switch
                    checked={preferences.overlay ?? true}
                    onCheckedChange={(value) =>
                        update({ preferences: { overlay: value } })
                    }
                />
            </div>

            <div className="flex w-full flex-row items-center justify-between gap-2">
                <div className="flex flex-col gap-1">
                    <Label>Контент 18+</Label>
                    <span className="text-muted-foreground text-xs">
                        Показувати відвертий контент без попередження
                    </span>
                </div>

                <Switch
                    checked={preferences.show_nsfw ?? false}
                    onCheckedChange={handleChangeShowNsfw}
                />
            </div>
        </div>
    );
};

export default GeneralSettings;
