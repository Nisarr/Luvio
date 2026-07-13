export const colors = {
  surface: '#FDFDFB',
  onSurface: '#1C1C1A',
  surfaceSecondary: '#FFFFFF',
  onSurfaceSecondary: '#3A3A38',
  surfaceTertiary: '#F4F4F0',
  onSurfaceTertiary: '#5C5C58',
  surfaceInverse: '#1C1C1A',
  onSurfaceInverse: '#FDFDFB',
  brand: '#4A6B52',
  brandPrimary: '#4A6B52',
  onBrandPrimary: '#FFFFFF',
  brandSecondary: '#D8E2DA',
  onBrandSecondary: '#2A4530',
  brandTertiary: '#EAF0EB',
  onBrandTertiary: '#2A4530',
  success: '#3C6E47',
  warning: '#D48D3A',
  error: '#C94A4A',
  border: '#E6E6E2',
  borderStrong: '#D1D1CB',
  divider: '#F4F4F0',
  muted: '#8A8A85',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = {
  sm: 6,
  md: 12,
  lg: 20,
  pill: 999,
};

export const typography = {
  size: { sm: 12, base: 14, lg: 16, xl: 20, xxl: 24, xxxl: 32 },
  weight: {
    regular: '400' as const,
    medium: '500' as const,
    semi: '600' as const,
    bold: '700' as const,
  },
};

export const shadows = {
  soft: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
};

export const categoryIcons: Record<string, string> = {
  cleaning: 'sparkles-outline',
  gardening: 'leaf-outline',
  moving: 'cube-outline',
  repairs: 'hammer-outline',
  delivery: 'bicycle-outline',
  assembly: 'construct-outline',
  petcare: 'paw-outline',
  tutoring: 'book-outline',
  other: 'grid-outline',
};
