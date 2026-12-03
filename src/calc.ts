import type { BuyList, Txn } from './types';

export const sameMonth = (ts: number, y: number, m: number) => {
  const d = new Date(ts);
  return d.getFullYear() === y && d.getMonth() === m;
};

export const monthLabel = (y: number, m: number) =>
  new Date(y, m, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

export function monthTotals(txns: Txn[], y: number, m: number) {
  const list = txns.filter((t) => sameMonth(t.date, y, m));
  const spent = list.filter((t) => t.kind === 'expense').reduce((a, t) => a + t.amount, 0);
  const extraIncome = list.filter((t) => t.kind === 'income').reduce((a, t) => a + t.amount, 0);
  const byCat: Record<string, number> = {};
  list.forEach((t) => {
    if (t.kind === 'expense') byCat[t.categoryId ?? 'none'] = (byCat[t.categoryId ?? 'none'] ?? 0) + t.amount;
  });
  return { list, spent, extraIncome, byCat };
}

export function listTotals(l: BuyList) {
  const total = l.items.reduce((a, i) => a + i.price * i.qty, 0);
  const bought = l.items.filter((i) => i.bought).reduce((a, i) => a + i.price * i.qty, 0);
  return {
    total,
    bought,
    toBuy: total - bought,
    left: l.budget - total,
    done: l.items.filter((i) => i.bought).length,
  };
}

export const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
};

export const shortDate = (ts: number) =>
  new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
