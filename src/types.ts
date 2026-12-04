/* ---------- Notes ---------- */
export type BlockType = 'text' | 'heading' | 'check' | 'bullet' | 'number' | 'drawing';
export type Stroke = { d: string; color: string; width: number };
/** One line/paragraph of a note (or a drawing). */
export type Block = {
  id: string;
  type: BlockType;
  text: string;
  checked?: boolean;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strokes?: Stroke[];
  w?: number; // drawing canvas size
  h?: number;
};

export type Note = {
  id: string;
  title: string;
  body: string; // plain-text copy of the blocks (search + older versions)
  blocks?: Block[];
  photos: string[];
  color: string;
  pinned: boolean;
  updatedAt: number;
};

export type ListItem = {
  id: string;
  title: string;
  price: number;
  qty: number;
  description: string;
  bought: boolean;
};

export type BuyList = {
  id: string;
  title: string;
  emoji: string;
  budget: number;
  items: ListItem[];
  createdAt: number;
};

export type Category = {
  id: string;
  name: string;
  emoji: string;
  planned: number;
};

export type Txn = {
  id: string;
  kind: 'expense' | 'income';
  amount: number;
  categoryId: string | null;
  note: string;
  date: number;
};

export type Todo = { id: string; text: string; done: boolean };
export type Goal = { id: string; name: string; emoji: string; target: number; saved: number };
export type Counter = { id: string; name: string; count: number };
export type Countdown = { id: string; name: string; date: string };

/* ---------- Year plan ---------- */
export type PlanGroup = 'deduction' | 'savings' | 'bills' | 'budget' | 'wants';
export type PlanLine = { id: string; name: string; amount: number; group: PlanGroup };

/**
 * A month only stores what is different from the usual month:
 * changed amounts, skipped lines and one-time extras.
 */
export type MonthAdjust = {
  income?: number;
  amounts: Record<string, number>;
  skip: string[];
  extras: PlanLine[];
};

export type YearPlan = {
  id: string;
  year: number;
  income: number; // usual monthly income
  lines: PlanLine[]; // the usual month, applied to every month
  months: Record<string, MonthAdjust>; // key "0".."11"
};

export type AppState = {
  profile: { name: string; currency: string; avatar?: import('./components/DogAvatar').Breed };
  notes: Note[];
  lists: BuyList[];
  budget: { income: number; categories: Category[]; txns: Txn[] };
  todos: Todo[];
  goals: Goal[];
  counters: Counter[];
  countdowns: Countdown[];
  yearPlans: YearPlan[];
};
