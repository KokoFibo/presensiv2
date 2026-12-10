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
            50: '#FFF1F0',
            100: '#FFE0DD',
            200: '#FFC7C2',
            300: '#FFA29A',
            400: '#F56D62',
            500: '#DC3E34',
            600: '#B91C1C',
            700: '#991B1B',
            800: '#7F1D1D',
            900: '#681B1B',
            950: '#390A0A',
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
                    50: '#FFFCF5',
                    100: '#FAF4E8',
                    200: '#F1E6D2',
                    300: '#E4D2B3',
                    400: '#C4A877',
                    500: '#95754A',
                    600: '#715637',
                    700: '#55402B',
                    800: '#3D2D20',
                    900: '#281D16',
                    950: '#17100C',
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
