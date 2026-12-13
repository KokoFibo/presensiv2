import Aura from '@primeuix/themes/aura';
import { definePreset } from '@primeuix/themes';

export const preset = definePreset(Aura, {
    semantic: {
        transitionDuration: '0.18s',
        focusRing: {
            width: '2px',
            style: 'solid',
            color: '{primary.500}',
            offset: '2px',
        },
        primary: {
            50: '#EDF5FF',
            100: '#DCECFF',
            200: '#B8D8FF',
            300: '#84BDFF',
            400: '#4B95EE',
            500: '#2F6BD8',
            600: '#2458C5',
            700: '#1E47A7',
            800: '#183A83',
            900: '#183048',
            950: '#10253A',
        },
        formField: {
            paddingX: '0.85rem',
            paddingY: '0.7rem',
            borderRadius: '{border.radius.lg}',
            focusRing: {
                width: '0',
                style: 'none',
                color: 'transparent',
                offset: '0',
                shadow: '0 0 0 3px color-mix(in srgb, {primary.500} 28%, transparent)',
            },
        },
        colorScheme: {
            light: {
                surface: {
                    0: '#FFFFFF',
                    50: '#F7FBFF',
                    100: '#EDF6FC',
                    200: '#DBEAF4',
                    300: '#C7DCE9',
                    400: '#91AFC5',
                    500: '#647F93',
                    600: '#4B667A',
                    700: '#31516B',
                    800: '#213D54',
                    900: '#183048',
                    950: '#0F2233',
                },
                primary: {
                    color: '{primary.600}',
                    contrastColor: '#FFFFFF',
                    hoverColor: '{primary.700}',
                    activeColor: '{primary.800}',
                },
                highlight: {
                    background: '{primary.100}',
                    focusBackground: '{primary.200}',
                    color: '{primary.950}',
                    focusColor: '{primary.950}',
                },
                formField: {
                    focusBorderColor: '{primary.500}',
                    hoverBorderColor: '{surface.400}',
                    borderColor: '{surface.300}',
                },
            },
        },
    },
});
