import { Platform, ViewStyle } from 'react-native';

/** "Espresso & Tangerine": warm stone neutrals, espresso cards, orange as the accent. */
export const colors = {
  primary: '#FF6A1F',
  primaryDark: '#DD4F0D',
  primarySoft: '#FFE0CC',
  primaryTint: '#FFF0E6',
  bg: '#F4F1EC', // warm stone "grouped background"
  card: '#FFFFFF',
  text: '#1A1614',
  label2: '#57504A', // secondary label
  muted: '#9A9189',
  border: '#E9E3DB',
  hairline: 'rgba(30,22,16,0.08)',
  fill: '#EFEBE5', // input / control fill
  control: '#E8E2DA', // secondary keys and steppers
  placeholder: '#B9B0A7',
  chevron: '#CEC6BD',
  espresso: '#1E1814',
  success: '#22A867',
  successSoft: '#DFF4E8',
  danger: '#E5483D',
  dangerSoft: '#FCE4E1',
  warning: '#DB9008',
  warningSoft: '#FFF2D3',
  yellow: '#FFC53D',
  white: '#FFFFFF',
};

/** Gradient stops. Top-left → bottom-right. */
export const gradients = {
  primary: ['#FF9C5A', '#FF6A1F', '#EC4E0C'] as const,
  sunset: ['#FFAE63', '#FF6A1F', '#E2440B'] as const,
  /** Default for summary cards: espresso with an orange glow. */
  hero: ['#3B2F28', '#241C17', '#171210'] as const,
  danger: ['#FF8A7A', '#E5483D', '#CC2F26'] as const,
  success: ['#5AD394', '#22A867', '#178C53'] as const,
  dark: ['#342922', '#1E1814'] as const,
  sheen: ['rgba(255,255,255,0.45)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0)'] as const,
};

/** Icon tile palettes: [light, dark] gradient. Feels like iOS Settings icons. */
export const tints = {
  orange: ['#FFB15E', '#FF6A00'],
  amber: ['#FFD666', '#F5A300'],
  red: ['#FF8A80', '#E5342A'],
  pink: ['#FF9CC2', '#E5487F'],
  purple: ['#C9A2FF', '#8A4DEB'],
  indigo: ['#9BA8FF', '#5161E8'],
  blue: ['#7CC4FF', '#1E88F0'],
  teal: ['#6FE3D6', '#14A99A'],
  green: ['#7EE0A6', '#24A962'],
  brown: ['#D9AE8A', '#9A6A45'],
  gray: ['#C8C2BD', '#8E857E'],
} as const;
export type Tint = keyof typeof tints;

/** Pastel backgrounds a user can pick for notes. */
export const pastels = ['#FFFFFF', '#FFE7D6', '#FFF4CC', '#E0F4E8', '#E0ECFB', '#ECE3FB', '#FBE3EA'];

/** Plus Jakarta Sans everywhere: heavy weights for titles and money (it has ₱ ₹ ₩ glyphs), lighter for reading. */
export const fonts = {
  title: 'PlusJakartaSans_700Bold',
  titleBold: 'PlusJakartaSans_800ExtraBold',
  titleMedium: 'PlusJakartaSans_600SemiBold',
  body: 'PlusJakartaSans_500Medium',
  bodyRegular: 'PlusJakartaSans_400Regular',
  bodyBold: 'PlusJakartaSans_700Bold',
  bodyItalic: 'PlusJakartaSans_400Regular_Italic',
  bodyBoldItalic: 'PlusJakartaSans_700Bold_Italic',
};

export const radius = { sm: 10, md: 14, lg: 22, xl: 28, pill: 999 };

/** Quiet, neutral card shadow. Cards also carry a hairline border, so the shadow can stay subtle. */
export const shadow: ViewStyle = Platform.select<ViewStyle>({
  ios: { shadowColor: '#1E140C', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } },
  android: { elevation: 1, shadowColor: '#1E140C' },
  default: { boxShadow: '0 1px 2px rgba(30,20,12,0.04), 0 4px 14px rgba(30,20,12,0.05)' } as ViewStyle,
})!;

/** Deeper but still soft shadow for floating things (summary cards, tab bar, sheets). */
export const shadowLg: ViewStyle = Platform.select<ViewStyle>({
  ios: { shadowColor: '#1E140C', shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
  android: { elevation: 4, shadowColor: '#1E140C' },
  default: { boxShadow: '0 2px 6px rgba(30,20,12,0.06), 0 12px 28px rgba(30,20,12,0.12)' } as ViewStyle,
})!;

/** Small tinted lift under coloured buttons (kept subtle on purpose). */
export const glow = (color = '#FF6A1F'): ViewStyle =>
  Platform.select<ViewStyle>({
    ios: { shadowColor: color, shadowOpacity: 0.22, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
    android: { elevation: 2, shadowColor: color },
    default: { boxShadow: `0 4px 12px ${color}33` } as ViewStyle,
  })!;
