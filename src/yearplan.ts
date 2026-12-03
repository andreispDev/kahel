import { uid } from './store';
import type { MonthAdjust, PlanGroup, PlanLine, YearPlan } from './types';
import type { Tint } from './theme';
import type { IconName } from './ui';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));

export const GROUPS: { key: PlanGroup; label: string; icon: IconName; tint: Tint; hint: string; oneTime: string }[] = [
  { key: 'deduction', label: 'Deductions', icon: 'shield-checkmark', tint: 'indigo', hint: 'Taken from your pay (SSS, PhilHealth…)', oneTime: 'deduction' },
  { key: 'savings', label: 'Savings', icon: 'wallet', tint: 'green', hint: 'Set aside first', oneTime: 'savings' },
  { key: 'bills', label: 'Bills', icon: 'receipt', tint: 'blue', hint: 'Rent, electricity, water, internet, load…', oneTime: 'bill' },
  { key: 'budget', label: 'Budget', icon: 'cart', tint: 'orange', hint: 'Food, allowance and daily needs', oneTime: 'expense' },
  { key: 'wants', label: 'Wants', icon: 'bag-handle', tint: 'pink', hint: 'Shopping, eating out, treats — nice to have, not needed', oneTime: 'treat' },
];

/** Groups that are money going out after take-home pay (not savings). */
export const SPEND_GROUPS: PlanGroup[] = ['bills', 'budget', 'wants'];

export const emptyAdjust = (): MonthAdjust => ({ amounts: {}, skip: [], extras: [] });

export type ResolvedLine = PlanLine & {
  usual: number; // amount in the usual month
  changed: boolean; // amount differs this month
  skipped: boolean;
  extra: boolean; // one-time item for this month only
};

/** The lines and income for one month: the usual month plus that month's changes. */
export function resolveMonth(plan: YearPlan, m: number) {
  const adj = plan.months[String(m)] ?? emptyAdjust();
  const lines: ResolvedLine[] = plan.lines.map((l) => {
    const has = l.id in adj.amounts;
    const skipped = adj.skip.includes(l.id);
    return {
      ...l,
      usual: l.amount,
      amount: skipped ? 0 : has ? adj.amounts[l.id] : l.amount,
      changed: has && adj.amounts[l.id] !== l.amount,
      skipped,
      extra: false,
    };
  });
  adj.extras.forEach((e) => lines.push({ ...e, usual: 0, changed: false, skipped: false, extra: true }));
  const income = adj.income ?? plan.income;
  return { income, incomeChanged: adj.income !== undefined && adj.income !== plan.income, lines, adj };
}

export type Summary = {
  gross: number;
  deductions: number;
  net: number;
  savings: number;
  bills: number;
  budget: number;
  wants: number;
  spending: number; // bills + budget + wants
  left: number;
};

export function summarize(income: number, lines: { group: PlanGroup; amount: number }[]): Summary {
  const sum = (g: PlanGroup) => lines.filter((l) => l.group === g).reduce((a, l) => a + l.amount, 0);
  const deductions = sum('deduction');
  const savings = sum('savings');
  const bills = sum('bills');
  const budget = sum('budget');
  const wants = sum('wants');
  const spending = bills + budget + wants;
  const net = income - deductions;
  return { gross: income, deductions, net, savings, bills, budget, wants, spending, left: net - savings - spending };
}

export const monthSummary = (plan: YearPlan, m: number) => {
  const r = resolveMonth(plan, m);
  return summarize(r.income, r.lines);
};

/** Whole-year totals, plus a per-item total (e.g. SSS for the whole year). */
export function yearSummary(plan: YearPlan) {
  const total: Summary = { gross: 0, deductions: 0, net: 0, savings: 0, bills: 0, budget: 0, wants: 0, spending: 0, left: 0 };
  const perItem = new Map<string, { name: string; group: PlanGroup; total: number }>();
  const months: Summary[] = [];
  for (let m = 0; m < 12; m++) {
    const r = resolveMonth(plan, m);
    const s = summarize(r.income, r.lines);
    months.push(s);
    (Object.keys(total) as (keyof Summary)[]).forEach((k) => (total[k] += s[k]));
    r.lines.forEach((l) => {
      const key = `${l.group}:${l.name.trim().toLowerCase()}`;
      const cur = perItem.get(key) ?? { name: l.name, group: l.group, total: 0 };
      cur.total += l.amount;
      perItem.set(key, cur);
    });
  }
  return { total, months, perItem: [...perItem.values()].filter((p) => p.total !== 0) };
}

export const monthIsCustom = (plan: YearPlan, m: number) => {
  const a = plan.months[String(m)];
  return !!a && (a.income !== undefined || Object.keys(a.amounts).length > 0 || a.skip.length > 0 || a.extras.length > 0);
};

/** Starter plan, based on a typical Filipino payslip. Everything is editable. */
export function starterPlan(year: number): YearPlan {
  const l = (name: string, amount: number, group: PlanGroup): PlanLine => ({ id: uid(), name, amount, group });
  return {
    id: uid(),
    year,
    income: 40000,
    lines: [
      l('PhilHealth', 3000, 'deduction'),
      l('SSS', 3000, 'deduction'),
      l('Pag-IBIG', 3000, 'deduction'),
      l('Savings', 10000, 'savings'),
      l('Allowance', 4000, 'budget'),
      l('Food', 5000, 'budget'),
      l('Dogs', 3400, 'budget'),
      l('Others', 4000, 'budget'),
    ],
    months: {},
  };
}

/** New year based on an old one: same usual month, fresh month-by-month changes. */
export function copyPlan(from: YearPlan, year: number): YearPlan {
  return { id: uid(), year, income: from.income, lines: from.lines.map((x) => ({ ...x, id: uid() })), months: {} };
}
