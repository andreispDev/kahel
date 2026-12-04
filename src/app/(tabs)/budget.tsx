import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { toNum, uid, useMoney, useStore } from '@/store';
import {
  Button, Card, Chip, confirm, Empty, Fab, Field, Header, Hero, HeroStat, heroText, IconBtn, IconPicker, IconTile, ListGroup, ListRow,
  Progress, Row, Screen, SectionLabel, Segment, Sheet, styles, T,
} from '@/ui';
import { CATEGORY_ICONS } from '@/icons';
import { YearOverview } from '@/components/YearOverview';
import { colors, fonts, gradients } from '@/theme';
import { monthLabel, monthTotals, shortDate } from '@/calc';
import type { Category, Txn } from '@/types';
import { showActions } from '@/actionChannel';


type TxnDraft = { id?: string; kind: 'expense' | 'income'; amount: string; categoryId: string | null; note: string; date: number };
type CatDraft = { id?: string; name: string; emoji: string; planned: string };

export default function Budget() {
  const { state, update } = useStore();
  const money = useMoney();
  const params = useLocalSearchParams<{ add?: string; view?: string }>();
  const [view, setView] = useState<'month' | 'year'>(params.view === 'year' ? 'year' : 'month');
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [txn, setTxn] = useState<TxnDraft | null>(null);
  const [cat, setCat] = useState<CatDraft | null>(null);
  const [incomeEdit, setIncomeEdit] = useState<string | null>(null);

  const { income: baseIncome, categories, txns } = state.budget;
  const { list, spent, extraIncome, byCat } = monthTotals(txns, ym.y, ym.m);
  const income = baseIncome + extraIncome;
  const planned = categories.reduce((a, c) => a + c.planned, 0);
  const unassigned = baseIncome - planned;
  const left = income - spent;
  const isThisMonth = ym.y === now.getFullYear() && ym.m === now.getMonth();

  const dateForMonth = () => (isThisMonth ? Date.now() : new Date(ym.y, ym.m, 15, 12).getTime());
  const newTxn = (kind: 'expense' | 'income' = 'expense') =>
    setTxn({ kind, amount: '', categoryId: kind === 'expense' ? categories[0]?.id ?? null : null, note: '', date: dateForMonth() });

  useEffect(() => {
    if (params.view) {
      setView(params.view === 'year' ? 'year' : 'month');
      router.setParams({ view: undefined });
    }
  }, [params.view]);

  useEffect(() => {
    if (params.add) {
      setView('month');
      newTxn(params.add === 'income' ? 'income' : 'expense');
      router.setParams({ add: undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.add]);

  const shift = (d: number) => {
    const dt = new Date(ym.y, ym.m + d, 1);
    setYm({ y: dt.getFullYear(), m: dt.getMonth() });
  };

  const setBudget = (fn: (b: typeof state.budget) => typeof state.budget) => update((s) => ({ ...s, budget: fn(s.budget) }));

  const saveTxn = () => {
    if (!txn || toNum(txn.amount) <= 0) return;
    const t: Txn = { id: txn.id ?? uid(), kind: txn.kind, amount: toNum(txn.amount), categoryId: txn.kind === 'expense' ? txn.categoryId : null, note: txn.note.trim(), date: txn.date };
    setBudget((b) => ({ ...b, txns: txn.id ? b.txns.map((x) => (x.id === t.id ? t : x)) : [t, ...b.txns] }));
    setTxn(null);
  };

  const saveCat = () => {
    if (!cat || !cat.name.trim()) return;
    const c: Category = { id: cat.id ?? uid(), name: cat.name.trim(), emoji: cat.emoji, planned: toNum(cat.planned) };
    setBudget((b) => ({ ...b, categories: cat.id ? b.categories.map((x) => (x.id === c.id ? c : x)) : [...b.categories, c] }));
    setCat(null);
  };

  const catById = (id: string | null) => categories.find((c) => c.id === id);
  const sorted = [...list].sort((a, b) => b.date - a.date);

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Header title="Budget" subtitle="GIVE EVERY PESO A JOB" />
        <Segment
          options={[{ key: 'month', label: 'Monthly', icon: 'calendar-clear-outline' }, { key: 'year', label: 'Year plan', icon: 'calendar-outline' }]}
          value={view}
          onChange={setView}
        />

        {view === 'year' ? <YearOverview /> : (
        <>
        {/* Month switcher */}
        <Row style={{ justifyContent: 'space-between', marginBottom: 16 }}>
          <IconBtn name="chevron-back" onPress={() => shift(-1)} />
          <T v="h3">{monthLabel(ym.y, ym.m)}</T>
          <IconBtn name="chevron-forward" onPress={() => shift(1)} />
        </Row>

        {/* Overview */}
        <Hero colors={left < 0 ? gradients.danger : gradients.hero}>
          <Text style={heroText.label}>{left < 0 ? 'Overspent' : 'Left this month'}</Text>
          <Text style={heroText.amount} numberOfLines={1} adjustsFontSizeToFit>{money(left)}</Text>
          <View style={{ marginTop: 14, marginBottom: 16 }}>
            <Progress value={income ? spent / income : 0} light height={6} />
          </View>
          <Row style={{ justifyContent: 'space-between' }}>
            <Pressable onPress={() => setIncomeEdit(String(baseIncome || ''))} hitSlop={8}>
              <Row style={{ gap: 4 }}>
                <Text style={styles.heroLabel}>Monthly income</Text>
                <Ionicons name="pencil" size={11} color="rgba(255,255,255,0.75)" />
              </Row>
              <Text style={{ fontFamily: fonts.title, color: '#fff', fontSize: 16 }}>{money(income)}</Text>
            </Pressable>
            <HeroStat label="Spent" value={money(spent)} align="right" />
          </Row>
        </Hero>

        {unassigned !== 0 && (
          <Row style={{ backgroundColor: unassigned < 0 ? colors.dangerSoft : colors.successSoft, padding: 12, borderRadius: 14, marginTop: 14 }}>
            <Ionicons name={unassigned < 0 ? 'alert-circle' : 'information-circle'} size={18} color={unassigned < 0 ? colors.danger : colors.success} />
            <T v="small" style={{ flex: 1, color: colors.text }}>
              {unassigned < 0
                ? `You planned ${money(-unassigned)} more than your income.`
                : `${money(unassigned)} of your income isn’t planned yet.`}
            </T>
          </Row>
        )}

        {/* Categories */}
        <SectionLabel title="Plan" action={{ label: 'Add category', onPress: () => setCat({ name: '', emoji: 'ion:food', planned: '' }) }} />
        <ListGroup>
          {categories.map((c) => {
            const used = byCat[c.id] ?? 0;
            const over = used > c.planned;
            return (
              <ListRow
                key={c.id}
                title={c.name}
                subtitle={`${money(used)} of ${money(c.planned)}`}
                tile={<IconTile value={c.emoji} size={38} />}
                value={money(c.planned - used)}
                valueColor={over ? colors.danger : colors.success}
                onPress={() => setCat({ id: c.id, name: c.name, emoji: c.emoji, planned: String(c.planned || '') })}
                onLongPress={() =>
                  showActions({
                    title: c.name,
                    subtitle: `Category · ${money(c.planned)} a month`,
                    actions: [
                      { label: 'Edit', icon: 'create-outline', onPress: () => setCat({ id: c.id, name: c.name, emoji: c.emoji, planned: String(c.planned || '') }) },
                      { label: 'Log an expense here', icon: 'add-circle-outline', onPress: () => setTxn({ kind: 'expense', amount: '', categoryId: c.id, note: '', date: dateForMonth() }) },
                      {
                        label: 'Delete', icon: 'trash-outline', danger: true,
                        onPress: () => confirm('Delete category?', 'Past expenses stay, but lose their category.', () =>
                          setBudget((b) => ({ ...b, categories: b.categories.filter((x) => x.id !== c.id), txns: b.txns.map((x) => (x.categoryId === c.id ? { ...x, categoryId: null } : x)) }))),
                      },
                    ],
                  })
                }
              >
                <View style={{ marginTop: 8 }}>
                  <Progress value={c.planned ? used / c.planned : used ? 1 : 0} color={over ? colors.danger : undefined} height={5} />
                </View>
              </ListRow>
            );
          })}
        </ListGroup>

        {/* Transactions */}
        <SectionLabel title="Activity" action={{ label: 'Add income', onPress: () => newTxn('income') }} />
        {sorted.length === 0 ? (
          <Card><Empty icon="receipt" tint="gray" title="No spending logged" hint="Tap + to log an expense for this month." /></Card>
        ) : (
          <ListGroup>
            {sorted.map((t) => {
              const c = catById(t.categoryId);
              const isInc = t.kind === 'income';
              return (
                <ListRow
                  key={t.id}
                  title={t.note || (isInc ? 'Income' : c?.name ?? 'Expense')}
                  subtitle={`${shortDate(t.date)}${!isInc && c ? ` · ${c.name}` : ''}`}
                  tile={isInc ? <IconTile icon="arrow-down" tint="green" size={38} /> : <IconTile value={c?.emoji ?? 'ion:receipt'} size={38} />}
                  value={`${isInc ? '+' : '−'}${money(t.amount)}`}
                  valueColor={isInc ? colors.success : colors.text}
                  chevron={false}
                  onPress={() => setTxn({ ...t, amount: String(t.amount) })}
                  onLongPress={() =>
                    showActions({
                      title: t.note || (isInc ? 'Income' : c?.name ?? 'Expense'),
                      subtitle: `${isInc ? 'Income' : 'Expense'} · ${money(t.amount)} · ${shortDate(t.date)}`,
                      actions: [
                        { label: 'Edit', icon: 'create-outline', onPress: () => setTxn({ ...t, amount: String(t.amount) }) },
                        { label: 'Log again today', icon: 'copy-outline', onPress: () => setBudget((b) => ({ ...b, txns: [{ ...t, id: uid(), date: Date.now() }, ...b.txns] })) },
                        { label: 'Delete', icon: 'trash-outline', danger: true, onPress: () => confirm('Delete entry?', 'This can’t be undone.', () => setBudget((b) => ({ ...b, txns: b.txns.filter((x) => x.id !== t.id) }))) },
                      ],
                    })
                  }
                />
              );
            })}
          </ListGroup>
        )}
        </>
        )}
      </Screen>
      {view === 'month' && <Fab aboveTabs onPress={() => newTxn('expense')} />}

      {/* Transaction sheet */}
      <Sheet visible={!!txn} onClose={() => setTxn(null)} title={txn?.id ? 'Edit entry' : txn?.kind === 'income' ? 'Add income' : 'Add expense'}>
        {txn && (
          <>
            <Segment
              options={[{ key: 'expense', label: 'Expense', icon: 'arrow-up' }, { key: 'income', label: 'Income', icon: 'arrow-down' }]}
              value={txn.kind}
              onChange={(kind) => setTxn({ ...txn, kind, categoryId: kind === 'expense' ? txn.categoryId ?? categories[0]?.id ?? null : txn.categoryId })}
            />
            <Field label="Amount" value={txn.amount} onChangeText={(amount) => setTxn({ ...txn, amount })} keyboardType="decimal-pad" placeholder="0" autoFocus={!txn.id} style={{ fontSize: 22, fontFamily: fonts.title }} />
            {txn.kind === 'expense' && (
              <>
                <T v="label" style={{ marginBottom: 8, marginLeft: 4 }}>Category</T>
                <Row style={{ flexWrap: 'wrap', marginBottom: 14, gap: 8 }}>
                  {categories.map((c) => (
                    <Chip key={c.id} tile={c.emoji} label={c.name} active={txn.categoryId === c.id} onPress={() => setTxn({ ...txn, categoryId: c.id })} />
                  ))}
                </Row>
              </>
            )}
            <Field label="Note" value={txn.note} onChangeText={(note) => setTxn({ ...txn, note })} placeholder="What was it for?" />
            <Button title="Save" icon="checkmark" onPress={saveTxn} />
            {txn.id && (
              <Button title="Delete entry" variant="ghost" icon="trash-outline" style={{ marginTop: 8 }} onPress={() => {
                const tid = txn.id;
                setTxn(null);
                confirm('Delete entry?', 'This can’t be undone.', () => setBudget((b) => ({ ...b, txns: b.txns.filter((x) => x.id !== tid) })));
              }} />
            )}
          </>
        )}
      </Sheet>

      {/* Category sheet */}
      <Sheet visible={!!cat} onClose={() => setCat(null)} title={cat?.id ? 'Edit category' : 'New category'}>
        {cat && (
          <>
            <Field label="Name" value={cat.name} onChangeText={(name) => setCat({ ...cat, name })} placeholder="e.g. Groceries" />
            <Field label="Planned per month" value={cat.planned} onChangeText={(planned) => setCat({ ...cat, planned })} keyboardType="decimal-pad" placeholder="0" />
            <T v="label" style={{ marginBottom: 10, marginLeft: 4 }}>Icon</T>
            <IconPicker options={CATEGORY_ICONS} value={cat.emoji} onChange={(emoji) => setCat({ ...cat, emoji })} />
            <Button title="Save" icon="checkmark" onPress={saveCat} />
            {cat.id && (
              <Button title="Delete category" variant="ghost" icon="trash-outline" style={{ marginTop: 8 }} onPress={() => {
                const cid = cat.id;
                setCat(null);
                confirm('Delete category?', 'Past expenses stay, but lose their category.', () =>
                  setBudget((b) => ({
                    ...b,
                    categories: b.categories.filter((x) => x.id !== cid),
                    txns: b.txns.map((x) => (x.categoryId === cid ? { ...x, categoryId: null } : x)),
                  })));
              }} />
            )}
          </>
        )}
      </Sheet>

      <Sheet visible={incomeEdit !== null} onClose={() => setIncomeEdit(null)} title="Monthly income">
        <Field label="How much do you get each month?" value={incomeEdit ?? ''} onChangeText={setIncomeEdit} keyboardType="decimal-pad" autoFocus placeholder="20,000" />
        <T v="small" style={{ marginBottom: 12 }}>Extra money (bonus, gifts) can be logged as “Income” in Activity.</T>
        <Button title="Save" icon="checkmark" onPress={() => {
          setBudget((b) => ({ ...b, income: toNum(incomeEdit ?? '') }));
          setIncomeEdit(null);
        }} />
      </Sheet>
    </View>
  );
}
