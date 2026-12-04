import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { toNum, uid, useMoney, useStore } from '@/store';
import {
  Button, Checkbox, confirm, Empty, Fab, Field, Hero, HeroStat, heroText, IconBtn, ListGroup, ListRow, NavBar, Progress, Row, Screen, Segment, Sheet, T,
} from '@/ui';
import { colors, fonts, gradients } from '@/theme';
import { listTotals } from '@/calc';
import type { BuyList, ListItem } from '@/types';
import { showActions } from '@/actionChannel';

type Draft = { id?: string; title: string; price: string; qty: string; description: string };
const blank: Draft = { title: '', price: '', qty: '1', description: '' };

export default function ListDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, update } = useStore();
  const money = useMoney();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [budgetEdit, setBudgetEdit] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'todo' | 'done'>('all');

  const list = state.lists.find((l) => l.id === id);
  if (!list) {
    return (
      <Screen>
        <IconBtn name="chevron-back" onPress={() => router.back()} />
        <Empty icon="help-circle" tint="gray" title="List not found" />
      </Screen>
    );
  }
  const t = listTotals(list);
  const over = t.left < 0;

  const patchList = (fn: (l: BuyList) => BuyList) =>
    update((s) => ({ ...s, lists: s.lists.map((l) => (l.id === id ? fn(l) : l)) }));
  const patchItem = (itemId: string, p: Partial<ListItem>) =>
    patchList((l) => ({ ...l, items: l.items.map((i) => (i.id === itemId ? { ...i, ...p } : i)) }));

  const saveDraft = (addAnother = false) => {
    if (!draft || !draft.title.trim()) return;
    const item: ListItem = {
      id: draft.id ?? uid(),
      title: draft.title.trim(),
      price: toNum(draft.price),
      qty: Math.max(1, toNum(draft.qty) || 1),
      description: draft.description.trim(),
      bought: list.items.find((i) => i.id === draft.id)?.bought ?? false,
    };
    patchList((l) => ({
      ...l,
      items: draft.id ? l.items.map((i) => (i.id === draft.id ? item : i)) : [...l.items, item],
    }));
    setDraft(addAnother ? { ...blank } : null);
  };

  const removeItem = (item: ListItem) =>
    confirm('Remove item?', `“${item.title}” will be removed from this list.`, () =>
      patchList((l) => ({ ...l, items: l.items.filter((i) => i.id !== item.id) })), 'Remove');

  const deleteList = () =>
    confirm('Delete list?', `“${list.title}” and all its items will be deleted.`, () => {
      update((s) => ({ ...s, lists: s.lists.filter((l) => l.id !== id) }));
      router.back();
    });

  const items = [...list.items]
    .filter((i) => (filter === 'todo' ? !i.bought : filter === 'done' ? i.bought : true))
    .sort((a, b) => Number(a.bought) - Number(b.bought));

  // Live preview of the remaining budget while typing a new item.
  const draftCost = draft ? toNum(draft.price) * Math.max(1, toNum(draft.qty) || 1) : 0;
  const prevCost = draft?.id ? (() => { const i = list.items.find((x) => x.id === draft.id); return i ? i.price * i.qty : 0; })() : 0;
  const afterDraft = t.left - draftCost + prevCost;

  return (
    <View style={{ flex: 1 }}>
      <Screen edges={['top', 'bottom']}>
        <NavBar
          title={list.title}
          subtitle={`${list.items.length} ITEMS`}
          onBack={() => router.back()}
          right={<IconBtn name="trash-outline" color={colors.danger} onPress={deleteList} />}
        />

        {/* Budget summary */}
        <Hero colors={over ? gradients.danger : gradients.hero}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Text style={heroText.label}>{over ? 'Over budget by' : 'Remaining'}</Text>
              <Text style={heroText.amount} numberOfLines={1} adjustsFontSizeToFit>{money(Math.abs(t.left))}</Text>
            </View>
            <Pressable
              onPress={() => setBudgetEdit(String(list.budget || ''))}
              style={({ pressed }) => [{ backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'flex-end', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' }, pressed && { opacity: 0.7 }]}
            >
              <Row style={{ gap: 4 }}>
                <Text style={{ fontFamily: fonts.bodyBold, color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>Budget</Text>
                <Ionicons name="pencil" size={11} color="rgba(255,255,255,0.8)" />
              </Row>
              <Text style={{ fontFamily: fonts.title, color: '#fff', fontSize: 16 }}>{money(list.budget)}</Text>
            </Pressable>
          </Row>
          <View style={{ marginVertical: 14 }}>
            <Progress value={list.budget ? t.total / list.budget : 0} light height={6} />
          </View>
          <Row style={{ justifyContent: 'space-between' }}>
            <HeroStat label="Total" value={money(t.total)} />
            <HeroStat label="Bought" value={money(t.bought)} align="center" />
            <HeroStat label="To buy" value={money(t.toBuy)} align="right" />
          </Row>
        </Hero>

        <View style={{ height: 16 }} />
        <Segment
          options={[
            { key: 'all', label: `All ${list.items.length}` },
            { key: 'todo', label: `To buy ${list.items.length - t.done}` },
            { key: 'done', label: `Bought ${t.done}` },
          ]}
          value={filter}
          onChange={setFilter}
        />

        {items.length === 0 ? (
          <Empty icon="basket" tint="green" title={list.items.length ? 'Nothing here' : 'Empty list'} hint={list.items.length ? undefined : 'Tap + to add things you plan to buy.'} />
        ) : (
          <ListGroup>
            {items.map((i) => (
              <ListRow
                key={i.id}
                title={i.title}
                titleStyle={i.bought ? { textDecorationLine: 'line-through', color: colors.muted } : undefined}
                subtitle={`${i.qty} × ${money(i.price)}${i.description ? ` · ${i.description}` : ''}`}
                tile={<Checkbox checked={i.bought} onPress={() => patchItem(i.id, { bought: !i.bought })} />}
                value={money(i.price * i.qty)}
                valueColor={i.bought ? colors.muted : colors.text}
                chevron={false}
                onPress={() => setDraft({ id: i.id, title: i.title, price: String(i.price || ''), qty: String(i.qty), description: i.description })}
                onLongPress={() =>
                  showActions({
                    title: i.title,
                    subtitle: `${i.qty} × ${money(i.price)}`,
                    actions: [
                      { label: 'Edit', icon: 'create-outline', onPress: () => setDraft({ id: i.id, title: i.title, price: String(i.price || ''), qty: String(i.qty), description: i.description }) },
                      { label: i.bought ? 'Mark as not bought' : 'Mark as bought', icon: i.bought ? 'arrow-undo-outline' : 'checkmark-circle-outline', onPress: () => patchItem(i.id, { bought: !i.bought }) },
                      { label: 'Duplicate', icon: 'copy-outline', onPress: () => patchList((l) => ({ ...l, items: [...l.items, { ...i, id: uid(), bought: false }] })) },
                      { label: 'Remove', icon: 'trash-outline', danger: true, onPress: () => removeItem(i) },
                    ],
                  })
                }
              />
            ))}
          </ListGroup>
        )}
        {list.items.length > 0 && <T v="small" style={{ textAlign: 'center', marginTop: 12 }}>Tap to edit · Long-press for options</T>}
      </Screen>
      <Fab onPress={() => setDraft({ ...blank })} />

      <Sheet visible={!!draft} onClose={() => setDraft(null)} title={draft?.id ? 'Edit item' : 'Add item'}>
        {draft && (
          <>
            <Field label="Item" value={draft.title} onChangeText={(title) => setDraft({ ...draft, title })} placeholder="e.g. Cooking oil" autoFocus={!draft.id} />
            <Row style={{ alignItems: 'flex-start' }}>
              <View style={{ flex: 2 }}>
                <Field label="Price" value={draft.price} onChangeText={(price) => setDraft({ ...draft, price })} placeholder="0" keyboardType="decimal-pad" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Qty" value={draft.qty} onChangeText={(qty) => setDraft({ ...draft, qty })} keyboardType="number-pad" />
              </View>
            </Row>
            <Field label="Description (optional)" value={draft.description} onChangeText={(description) => setDraft({ ...draft, description })} placeholder="Brand, size, store…" />
            <Row style={{ backgroundColor: afterDraft < 0 ? colors.dangerSoft : colors.successSoft, padding: 12, borderRadius: 16, marginBottom: 14 }}>
              <Ionicons name={afterDraft < 0 ? 'warning' : 'checkmark-circle'} size={18} color={afterDraft < 0 ? colors.danger : colors.success} />
              <T v="body" style={{ flex: 1 }}>
                {afterDraft < 0 ? `This puts you ${money(-afterDraft)} over budget` : `${money(afterDraft)} left after this`}
              </T>
            </Row>
            <Row>
              {!draft.id && <Button title="Save & add more" variant="soft" onPress={() => saveDraft(true)} style={{ flex: 1 }} />}
              <Button title={draft.id ? 'Save' : 'Add'} icon="checkmark" onPress={() => saveDraft()} style={{ flex: 1 }} />
            </Row>
            {draft.id && (
              <Button title="Remove item" variant="ghost" icon="trash-outline" style={{ marginTop: 8 }} onPress={() => {
                const it = list.items.find((x) => x.id === draft.id);
                setDraft(null);
                if (it) removeItem(it);
              }} />
            )}
          </>
        )}
      </Sheet>

      <Sheet visible={budgetEdit !== null} onClose={() => setBudgetEdit(null)} title="Set budget">
        <Field label="Budget for this list" value={budgetEdit ?? ''} onChangeText={setBudgetEdit} keyboardType="decimal-pad" autoFocus placeholder="2,500" />
        <Button title="Save" icon="checkmark" onPress={() => {
          patchList((l) => ({ ...l, budget: toNum(budgetEdit ?? '') }));
          setBudgetEdit(null);
        }} />
      </Sheet>
    </View>
  );
}

