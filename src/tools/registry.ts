import type { Tint } from '../theme';
import type { IconName } from '../ui';

export type ToolMeta = { key: string; name: string; icon: IconName; tint: Tint; desc: string };

export const TOOLS: ToolMeta[] = [
  { key: 'calculator', name: 'Calculator', icon: 'calculator', tint: 'orange', desc: 'Quick math' },
  { key: 'todo', name: 'To-do', icon: 'checkmark-done', tint: 'green', desc: 'Tick things off' },
  { key: 'split', name: 'Split bill', icon: 'people', tint: 'blue', desc: 'Who owes what' },
  { key: 'discount', name: 'Sale calc', icon: 'pricetag', tint: 'pink', desc: 'Price after % off' },
  { key: 'goals', name: 'Savings goals', icon: 'trending-up', tint: 'teal', desc: 'Watch it grow' },
  { key: 'days', name: 'Countdown', icon: 'hourglass', tint: 'purple', desc: 'Days until…' },
  { key: 'counter', name: 'Tally counter', icon: 'add-circle', tint: 'amber', desc: 'Count anything' },
  { key: 'convert', name: 'Converter', icon: 'swap-horizontal', tint: 'indigo', desc: 'Units & sizes' },
];
