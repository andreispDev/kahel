import type { Ionicons } from '@expo/vector-icons';
import type { Tint } from './theme';

type IonName = React.ComponentProps<typeof Ionicons>['name'];

/** Pickable icons. Saved in data as "ion:<key>". */
export const ICONS: Record<string, { icon: IonName; tint: Tint }> = {
  cart: { icon: 'cart', tint: 'orange' },
  basket: { icon: 'basket', tint: 'green' },
  gift: { icon: 'gift', tint: 'pink' },
  home: { icon: 'home', tint: 'blue' },
  food: { icon: 'restaurant', tint: 'orange' },
  fastfood: { icon: 'fast-food', tint: 'red' },
  coffee: { icon: 'cafe', tint: 'brown' },
  bag: { icon: 'bag-handle', tint: 'purple' },
  shirt: { icon: 'shirt', tint: 'indigo' },
  beauty: { icon: 'sparkles', tint: 'pink' },
  bills: { icon: 'flash', tint: 'amber' },
  wifi: { icon: 'wifi', tint: 'teal' },
  bus: { icon: 'bus', tint: 'teal' },
  car: { icon: 'car-sport', tint: 'red' },
  plane: { icon: 'airplane', tint: 'blue' },
  pet: { icon: 'paw', tint: 'brown' },
  health: { icon: 'medkit', tint: 'red' },
  fitness: { icon: 'barbell', tint: 'green' },
  school: { icon: 'school', tint: 'indigo' },
  book: { icon: 'book', tint: 'indigo' },
  game: { icon: 'game-controller', tint: 'purple' },
  film: { icon: 'film', tint: 'purple' },
  music: { icon: 'musical-notes', tint: 'pink' },
  phone: { icon: 'phone-portrait', tint: 'gray' },
  party: { icon: 'happy', tint: 'amber' },
  heart: { icon: 'heart', tint: 'red' },
  savings: { icon: 'wallet', tint: 'green' },
  cash: { icon: 'cash', tint: 'green' },
  card: { icon: 'card', tint: 'indigo' },
  diamond: { icon: 'diamond', tint: 'blue' },
  umbrella: { icon: 'umbrella', tint: 'teal' },
  tools: { icon: 'construct', tint: 'gray' },
  receipt: { icon: 'receipt', tint: 'gray' },
  flag: { icon: 'flag', tint: 'green' },
};

export const LIST_ICONS = ['cart', 'basket', 'gift', 'home', 'food', 'bag', 'shirt', 'beauty', 'plane', 'pet', 'party', 'receipt'];
export const CATEGORY_ICONS = ['food', 'fastfood', 'coffee', 'bills', 'wifi', 'bus', 'car', 'home', 'shirt', 'beauty', 'health', 'fitness', 'school', 'game', 'film', 'pet', 'gift', 'savings'];
export const GOAL_ICONS = ['savings', 'phone', 'plane', 'home', 'car', 'school', 'diamond', 'game', 'umbrella', 'heart', 'gift', 'flag'];

export const ion = (key: string) => `ion:${key}`;

export type Resolved = { kind: 'ion'; icon: IonName; tint: Tint } | { kind: 'emoji'; text: string };

/** Old data may hold emojis; new data holds "ion:<key>". Both render. */
export function resolveIcon(value: string | undefined, fallback = 'receipt'): Resolved {
  if (value?.startsWith('ion:')) {
    const hit = ICONS[value.slice(4)];
    if (hit) return { kind: 'ion', ...hit };
  }
  if (value && !value.startsWith('ion:')) return { kind: 'emoji', text: value };
  return { kind: 'ion', ...ICONS[fallback] };
}
