import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { toNum, uid, useMoney, useStore } from '@/store';
import { Button, Card, Checkbox, confirm, Empty, Field, IconBtn, IconPicker, IconTile, Progress, Row, Sheet, T, styles as ui } from '@/ui';
import { GOAL_ICONS } from '@/icons';
import { colors, fonts } from '@/theme';
import type { AppState } from '@/types';
import { Stepper } from './simple';
import { showActions } from '@/actionChannel';

/* ---------------- To-do ---------------- */
export function Todos() {
  const { state, update } = useStore();
  const [text, setText] = useState('');
  const add = () => {
    if (!text.trim()) return;
    update((s) => ({ ...s, todos: [...s.todos, { id: uid(), text: text.trim(), done: false }] }));
    setText('');
  };
  const todos = [...state.todos].sort((a, b) => Number(a.done) - Number(b.done));
  const done = state.todos.filter((t) => t.done).length;
  return (
    <View>
      <Row style={[ui.input, { paddingVertical: 4, marginBottom: 16 }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={add}
          returnKeyType="done"
          submitBehavior="submit"
          placeholder="Add a to-do…"
          placeholderTextColor={colors.placeholder}
          style={{ flex: 1, paddingVertical: 8, fontSize: 16, color: colors.text, fontFamily: fonts.body }}
        />
        <IconBtn name="add" onPress={add} bg={colors.primary} color="#fff" />
      </Row>
      {state.todos.length > 0 && (
        <View style={{ marginBottom: 14, gap: 6 }}>
          <T v="small">{done} of {state.todos.length} done</T>
          <Progress value={done / state.todos.length} color={colors.success} />
        </View>
      )}
      {todos.length === 0 ? (
        <Empty icon="checkmark-done" tint="green" title="Nothing to do" hint="Enjoy the free time, or add a task above." />
      ) : (
        todos.map((t) => (
          <Card
            key={t.id}
            style={{ marginBottom: 8, padding: 14, opacity: t.done ? 0.6 : 1 }}
            onLongPress={() =>
              showActions({
                title: t.text,
                subtitle: t.done ? 'To-do · done' : 'To-do',
                actions: [
                  { label: t.done ? 'Mark as not done' : 'Mark as done', icon: t.done ? 'arrow-undo-outline' : 'checkmark-circle-outline', onPress: () => update((s) => ({ ...s, todos: s.todos.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) })) },
                  { label: 'Delete', icon: 'trash-outline', danger: true, onPress: () => confirm('Delete to-do?', t.text, () => update((s) => ({ ...s, todos: s.todos.filter((x) => x.id !== t.id) }))) },
                ],
              })
            }
          >
            <Row>
              <Checkbox checked={t.done} onPress={() => update((s) => ({ ...s, todos: s.todos.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) }))} />
              <T style={[{ flex: 1, fontSize: 16 }, t.done && { textDecorationLine: 'line-through', color: colors.muted }]}>{t.text}</T>
              <Pressable hitSlop={10} onPress={() => update((s) => ({ ...s, todos: s.todos.filter((x) => x.id !== t.id) }))}>
                <Ionicons name="close-circle" size={22} color={colors.chevron} />
              </Pressable>
            </Row>
          </Card>
        ))
      )}
      {done > 0 && <Button title="Clear done" variant="ghost" icon="sparkles-outline" onPress={() => update((s) => ({ ...s, todos: s.todos.filter((t) => !t.done) }))} />}
    </View>
  );
}

/* ---------------- Savings goals ---------------- */
export function Goals() {
  const { state, update } = useStore();
  const money = useMoney();
  const [form, setForm] = useState<{ id?: string; name: string; emoji: string; target: string } | null>(null);
  const [deposit, setDeposit] = useState<{ id: string; amount: string } | null>(null);
  const setGoals = (fn: (g: AppState['goals']) => AppState['goals']) => update((s) => ({ ...s, goals: fn(s.goals) }));

  return (
    <View>
      {state.goals.length === 0 && <Empty icon="trending-up" tint="teal" title="No goals yet" hint="Saving for something? Add it here." />}
      {state.goals.map((g) => {
        const pct = g.target ? g.saved / g.target : 0;
        return (
          <Card
            key={g.id}
            style={{ marginBottom: 12 }}
            onPress={() => setForm({ id: g.id, name: g.name, emoji: g.emoji, target: String(g.target) })}
            onLongPress={() =>
              showActions({
                title: g.name,
                subtitle: `Goal · ${money(g.saved)} of ${money(g.target)}`,
                actions: [
                  { label: 'Add savings', icon: 'add-circle-outline', onPress: () => setDeposit({ id: g.id, amount: '' }) },
                  { label: 'Edit goal', icon: 'create-outline', onPress: () => setForm({ id: g.id, name: g.name, emoji: g.emoji, target: String(g.target) }) },
                  { label: 'Delete', icon: 'trash-outline', danger: true, onPress: () => confirm('Delete goal?', 'This can’t be undone.', () => setGoals((gs) => gs.filter((x) => x.id !== g.id))) },
                ],
              })
            }
          >
            <Row>
              <IconTile value={g.emoji} size={44} />
              <View style={{ flex: 1 }}>
                <T v="h3">{g.name}</T>
                <T v="small">{money(g.saved)} of {money(g.target)}</T>
              </View>
              <T v="h2" style={{ color: pct >= 1 ? colors.success : colors.primary }}>{Math.min(999, Math.round(pct * 100))}%</T>
            </Row>
            <View style={{ marginVertical: 12 }}>
              <Progress value={pct} color={pct >= 1 ? colors.success : colors.primary} height={12} />
            </View>
            <Row>
              <Button small title="Add savings" icon="add" style={{ flex: 1 }} onPress={() => setDeposit({ id: g.id, amount: '' })} />
              <Button small title="Withdraw" variant="soft" icon="remove" style={{ flex: 1 }} onPress={() => setDeposit({ id: g.id, amount: '-' })} />
            </Row>
          </Card>
        );
      })}
      <Button title="New goal" icon="flag" variant="soft" onPress={() => setForm({ name: '', emoji: 'ion:savings', target: '' })} />

      <Sheet visible={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit goal' : 'New goal'}>
        {form && (
          <>
            <Field label="Saving for" value={form.name} onChangeText={(name) => setForm({ ...form, name })} placeholder="e.g. Japan trip" />
            <Field label="Target amount" value={form.target} onChangeText={(target) => setForm({ ...form, target })} keyboardType="decimal-pad" placeholder="10,000" />
            <T v="label" style={{ marginBottom: 10, marginLeft: 4 }}>Icon</T>
            <IconPicker options={GOAL_ICONS} value={form.emoji} onChange={(emoji) => setForm({ ...form, emoji })} />
            <Button title="Save" icon="checkmark" onPress={() => {
              if (!form.name.trim()) return;
              const data = { name: form.name.trim(), emoji: form.emoji, target: toNum(form.target) };
              setGoals((gs) => (form.id ? gs.map((g) => (g.id === form.id ? { ...g, ...data } : g)) : [...gs, { id: uid(), saved: 0, ...data }]));
              setForm(null);
            }} />
            {form.id && (
              <Button title="Delete goal" variant="ghost" icon="trash-outline" style={{ marginTop: 8 }} onPress={() => {
                const gid = form.id;
                setForm(null);
                confirm('Delete goal?', 'This can’t be undone.', () => setGoals((gs) => gs.filter((g) => g.id !== gid)));
              }} />
            )}
          </>
        )}
      </Sheet>

      <Sheet visible={!!deposit} onClose={() => setDeposit(null)} title={deposit?.amount.startsWith('-') ? 'Withdraw' : 'Add savings'}>
        {deposit && (
          <>
            <Field label="Amount" value={deposit.amount.replace('-', '')} onChangeText={(a) => setDeposit({ ...deposit, amount: (deposit.amount.startsWith('-') ? '-' : '') + a })} keyboardType="decimal-pad" autoFocus placeholder="0" style={{ fontSize: 22, fontFamily: fonts.title }} />
            <Button title="Save" icon="checkmark" onPress={() => {
              const amt = toNum(deposit.amount);
              setGoals((gs) => gs.map((g) => (g.id === deposit.id ? { ...g, saved: Math.max(0, g.saved + amt) } : g)));
              setDeposit(null);
            }} />
          </>
        )}
      </Sheet>
    </View>
  );
}

/* ---------------- Tally counters ---------------- */
export function Counters() {
  const { state, update } = useStore();
  const [name, setName] = useState('');
  const set = (id: string, count: number) => update((s) => ({ ...s, counters: s.counters.map((c) => (c.id === id ? { ...c, count: Math.max(0, count) } : c)) }));
  return (
    <View>
      {state.counters.map((c) => (
        <Card
          key={c.id}
          style={{ marginBottom: 12, alignItems: 'center', gap: 10 }}
          onLongPress={() =>
            showActions({
              title: c.name,
              subtitle: `Counter · ${c.count}`,
              actions: [
                { label: 'Reset to 0', icon: 'refresh', onPress: () => set(c.id, 0) },
                { label: 'Delete', icon: 'trash-outline', danger: true, onPress: () => confirm('Delete counter?', c.name, () => update((s) => ({ ...s, counters: s.counters.filter((x) => x.id !== c.id) }))) },
              ],
            })
          }
        >
          <Row style={{ alignSelf: 'stretch' }}>
            <T v="h3" style={{ flex: 1 }}>{c.name}</T>
            <IconBtn name="refresh" size={17} onPress={() => set(c.id, 0)} />
            <IconBtn name="trash-outline" size={17} color={colors.danger} bg={colors.dangerSoft} onPress={() => confirm('Delete counter?', c.name, () => update((s) => ({ ...s, counters: s.counters.filter((x) => x.id !== c.id) })))} />
          </Row>
          <Stepper value={c.count} onChange={(n) => set(c.id, n)} />
        </Card>
      ))}
      {state.counters.length === 0 && <Empty icon="add-circle" tint="amber" title="No counters" hint="Count water, reps, days — anything." />}
      <Row>
        <View style={{ flex: 1 }}>
          <Field value={name} onChangeText={setName} placeholder="New counter name" />
        </View>
        <View style={{ marginBottom: 12 }}>
          <IconBtn name="add" bg={colors.primary} color="#fff" onPress={() => {
            if (!name.trim()) return;
            update((s) => ({ ...s, counters: [...s.counters, { id: uid(), name: name.trim(), count: 0 }] }));
            setName('');
          }} />
        </View>
      </Row>
    </View>
  );
}

/* ---------------- Countdowns ---------------- */
const daysUntil = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
};

export function Countdowns() {
  const { state, update } = useStore();
  const [form, setForm] = useState<{ name: string; date: string } | null>(null);
  const valid = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(new Date(d).getTime());
  const items = [...state.countdowns].sort((a, b) => daysUntil(a.date) - daysUntil(b.date));
  return (
    <View>
      {items.length === 0 && <Empty icon="hourglass" tint="purple" title="No countdowns" hint="Payday, birthdays, trips — see how many days are left." />}
      {items.map((c) => {
        const n = daysUntil(c.date);
        return (
          <Card key={c.id} style={{ marginBottom: 10 }} onLongPress={() =>
              showActions({
                title: c.name,
                subtitle: `Countdown · ${c.date}`,
                actions: [
                  { label: 'Delete', icon: 'trash-outline', danger: true, onPress: () => confirm('Delete countdown?', c.name, () => update((s) => ({ ...s, countdowns: s.countdowns.filter((x) => x.id !== c.id) }))) },
                ],
              })
            }>
            <Row>
              <View style={{ width: 70, height: 70, borderRadius: 22, backgroundColor: n < 0 ? '#EEE' : colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.titleBold, fontSize: 22, color: n < 0 ? colors.muted : colors.primaryDark }}>{Math.abs(n)}</Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 11, color: colors.muted }}>days</Text>
              </View>
              <View style={{ flex: 1 }}>
                <T v="h3">{c.name}</T>
                <T v="small">{n === 0 ? 'Today! 🎉' : n > 0 ? `to go · ${c.date}` : `ago · ${c.date}`}</T>
              </View>
            </Row>
          </Card>
        );
      })}
      {items.length > 0 && <T v="small" style={{ textAlign: 'center', marginBottom: 10 }}>Long-press to delete</T>}
      <Button title="New countdown" icon="add" variant="soft" onPress={() => setForm({ name: '', date: new Date().toISOString().slice(0, 10) })} />
      <Sheet visible={!!form} onClose={() => setForm(null)} title="New countdown">
        {form && (
          <>
            <Field label="What’s happening?" value={form.name} onChangeText={(name) => setForm({ ...form, name })} placeholder="e.g. Payday" autoFocus />
            <Field label="Date (YYYY-MM-DD)" value={form.date} onChangeText={(date) => setForm({ ...form, date })} placeholder="2026-12-25" />
            <Button title="Save" icon="checkmark" onPress={() => {
              if (!form.name.trim() || !valid(form.date)) return;
              update((s) => ({ ...s, countdowns: [...s.countdowns, { id: uid(), name: form.name.trim(), date: form.date }] }));
              setForm(null);
            }} />
          </>
        )}
      </Sheet>
    </View>
  );
}
