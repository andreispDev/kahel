import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { AppState } from './types';

const KEY = 'kahel:data:v1';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const sample = (): AppState => ({
  profile: { name: '', currency: '₱', avatar: 'shiba' },
  notes: [
    {
      id: uid(),
      title: 'Welcome to Kahel 🍊',
      body: 'Everything you make here is saved on your phone and works offline.\n\nTap + to add notes, photos, buy lists and budgets.',
      photos: [],
      color: '#FFE3CC',
      pinned: true,
      updatedAt: Date.now(),
    },
  ],
  lists: [
    {
      id: uid(),
      title: 'Grocery run',
      emoji: 'ion:cart',
      budget: 2500,
      createdAt: Date.now(),
      items: [
        { id: uid(), title: 'Rice 5kg', price: 280, qty: 1, description: 'Dinorado', bought: true },
        { id: uid(), title: 'Eggs', price: 9, qty: 12, description: 'Medium', bought: false },
        { id: uid(), title: 'Chicken', price: 210, qty: 2, description: '1kg each', bought: false },
      ],
    },
  ],
  budget: {
    income: 20000,
    categories: [
      { id: 'food', name: 'Food', emoji: 'ion:food', planned: 6000 },
      { id: 'bills', name: 'Bills', emoji: 'ion:bills', planned: 4500 },
      { id: 'transpo', name: 'Transport', emoji: 'ion:bus', planned: 2000 },
      { id: 'fun', name: 'Fun', emoji: 'ion:party', planned: 1500 },
      { id: 'savings', name: 'Savings', emoji: 'ion:savings', planned: 4000 },
    ],
    txns: [],
  },
  todos: [{ id: uid(), text: 'Try the budget planner', done: false }],
  goals: [{ id: uid(), name: 'New phone', emoji: 'ion:phone', target: 15000, saved: 3500 }],
  counters: [{ id: uid(), name: 'Glasses of water', count: 0 }],
  countdowns: [],
  yearPlans: [],
});

/** Older versions stored emojis; swap the ones we know for matching icons. */
const EMOJI_TO_ICON: Record<string, string> = {
  '🛒': 'cart', '🎁': 'gift', '🏠': 'home', '🍳': 'food', '🎒': 'bag', '✈️': 'plane', '🎂': 'party', '💄': 'beauty',
  '🐶': 'pet', '🧾': 'receipt', '🍜': 'food', '💡': 'bills', '🚌': 'bus', '🎉': 'party', '🐷': 'savings', '👕': 'shirt',
  '💊': 'health', '📚': 'book', '🎮': 'game', '☕': 'coffee', '📱': 'phone', '🐾': 'pet', '💅': 'beauty', '🚗': 'car',
  '🎓': 'school', '💍': 'diamond', '🛟': 'umbrella',
};
const mig = (e: string) => (EMOJI_TO_ICON[e] ? `ion:${EMOJI_TO_ICON[e]}` : e);
function migrateIcons(s: AppState): AppState {
  return {
    ...s,
    lists: s.lists.map((l) => ({ ...l, emoji: mig(l.emoji) })),
    budget: { ...s.budget, categories: s.budget.categories.map((c) => ({ ...c, emoji: mig(c.emoji) })) },
    goals: s.goals.map((g) => ({ ...g, emoji: mig(g.emoji) })),
  };
}

type Ctx = {
  state: AppState;
  ready: boolean;
  update: (fn: (s: AppState) => AppState) => void;
  reset: () => void;
  /** Replace everything with data from a backup (merged with defaults, like on app start). */
  restore: (data: Partial<AppState>) => void;
};

/** Merge saved/backed-up data over the defaults so fields added in later versions still exist. */
const hydrate = (d: AppState, parsed: Partial<AppState>): AppState =>
  migrateIcons({ ...d, ...parsed, budget: { ...d.budget, ...parsed.budget }, profile: { ...d.profile, ...parsed.profile } });

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(sample);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AppState>;
          // Merge with defaults so new fields added in later versions still exist.
          setState((d) => hydrate(d, parsed));
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
    }, 250);
  }, [state, ready]);

  const update = useCallback((fn: (s: AppState) => AppState) => setState(fn), []);
  const reset = useCallback(() => setState(sample()), []);
  const restore = useCallback((data: Partial<AppState>) => setState(hydrate(sample(), data)), []);

  return <StoreContext.Provider value={{ state, ready, update, reset, restore }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function useMoney() {
  const { state } = useStore();
  const cur = state.profile.currency;
  return (n: number) => {
    const sign = n < 0 ? '-' : '';
    const abs = Math.abs(n);
    const str = abs.toLocaleString('en-US', {
      minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    });
    return `${sign}${cur}${str}`;
  };
}

/** Parse loose user input like "2,500.50" into a number. */
export const toNum = (s: string) => {
  const n = parseFloat(s.replace(/[^0-9.\-]/g, ''));
  return isFinite(n) ? n : 0;
};
