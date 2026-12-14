import { getLegacyConsumerPalette, useNexTheme } from "@nex/theme-system";

// Deprecated consumer compatibility only. The Legacy MUI provider is still
// mounted for MD styled components until its structural contracts are migrated.
// All current MainTheme consumers read .palette; do not extend this facade.
export const MainTheme: any = () => {
    const { preferences } = useNexTheme();
    return { palette: getLegacyConsumerPalette(preferences) };
};
