export const Colors = {
  obsidian: '#181615',
  charcoal: '#2A2623',
  ivory: '#FAF8F5',
  warmWhite: '#FFFFFF',
  surfaceSoft: '#F3EFE9',
  champagne: '#B89352',
  champagneLight: '#F4EDE0',
  champagneMuted: '#D6BE91',
  rosewood: '#9B2C48',
  rosewoodSoft: '#F9EEF1',
  slate: '#6E675F',
  mutedText: '#9A9288',
  border: '#E8E2D9',
  darkBorder: '#35302C',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Typography = {
  brandTitle: {
    fontSize: 22,
    fontWeight: '400' as const,
    letterSpacing: 4,
  },
  heading: {
    fontSize: 18,
    fontWeight: '600' as const,
    letterSpacing: 0.3,
  },
  subheading: {
    fontSize: 15,
    fontWeight: '600' as const,
    letterSpacing: 0.2,
  },
  body: {
    fontSize: 13,
    fontWeight: '400' as const,
    lineHeight: 18,
  },
  caption: {
    fontSize: 11,
    fontWeight: '500' as const,
    letterSpacing: 0.8,
  },
} as const;
