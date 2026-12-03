import { Platform, ViewStyle } from 'react-native';

export const colors = {
  primary: '#FF7A1A',
  primaryDark: '#E25D00',
  primarySoft: '#FFE2CB',
  primaryTint: '#FFF2E7',
  bg: '#F8F4F0', // warm "grouped background"
  card: '#FFFFFF',
  text: '#1F140C',
  label2: '#5E4B3E', // secondary label
  muted: '#A08B7C',
  border: '#EFE6DE',
  hairline: 'rgba(60,35,15,0.08)',
  fill: '#F3ECE6', // input / control fill
  success: '#2FB36F',
  successSoft: '#E1F6EA',
  danger: '#EF4B3F',
  dangerSoft: '#FDE5E2',
  warning: '#E89B0C',
  warningSoft: '#FFF3D6',
  yellow: '#FFC53D',
  white: '#FFFFFF',
};

/** Gradient stops. Top-left → bottom-right. */
export const gradients = {
  primary: ['#FFAE5C', '#FF7A1A', '#F05A00'] as const,
  sunset: ['#FFB35C', '#FF7A1A', '#E8480C'] as const,
  danger: ['#FF8A7A', '#EF4B3F', '#D8322A'] as const,
  success: ['#5FD99A', '#2FB36F', '#1E9659'] as const,
  dark: ['#3A2A1F', '#24170F'] as const,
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
export const pastels = ['#FFFFFF', '#FFE6D1', '#FFF3C7', '#DFF5E8', '#DDEBFF', '#ECE0FF', '#FFE0EA'];

export const fonts = {
  title: 'Fredoka_600SemiBold',
  titleBold: 'Fredoka_700Bold',
  titleMedium: 'Fredoka_500Medium',
  body: 'Nunito_600SemiBold',
  bodyRegular: 'Nunito_400Regular',
  bodyBold: 'Nunito_800ExtraBold',
  bodyItalic: 'Nunito_400Regular_Italic',
  bodyBoldItalic: 'Nunito_800ExtraBold_Italic',
};

export const radius = { sm: 10, md: 14, lg: 22, xl: 28, pill: 999 };

/** Soft, layered shadow (a tight contact shadow is faked with a hairline border). */
export const shadow: ViewStyle = Platform.select<ViewStyle>({
  ios: { shadowColor: '#5A3214', shadowOpacity: 0.08, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
  android: { elevation: 3, shadowColor: '#5A3214' },
  default: { boxShadow: '0 1px 2px rgba(90,50,20,0.06), 0 8px 24px rgba(90,50,20,0.08)' } as ViewStyle,
})!;

/** Coloured glow under primary buttons and hero cards. */
export const glow = (color = '#FF7A1A'): ViewStyle =>
  Platform.select<ViewStyle>({
    ios: { shadowColor: color, shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
    android: { elevation: 8, shadowColor: color },
    default: { boxShadow: `0 10px 28px ${color}55` } as ViewStyle,
  })!;
