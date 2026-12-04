import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { toNum, uid, useMoney, useStore } from '@/store';
import { Button, Card, Empty, Fab, Field, Header, IconPicker, IconTile, Progress, Row, Screen, Sheet, T } from '@/ui';
import { colors, fonts } from '@/theme';
import { listTotals } from '@/calc';
import { LIST_ICONS } from '@/icons';
import { listActions } from '@/itemActions';

export default function Lists() {
  const { state, update } = useStore();
  const money = useMoney();
  const params = useLocalSearchParams<{ create?: string }>();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [budget, setBudget] = useState('');
  const [icon, setIcon] = useState('ion:cart');

  useEffect(() => {
    if (params.create) {
      setOpen(true);
      router.setParams({ create: undefined });
    }
  }, [params.create]);

  const create = () => {
    const id = uid();
    update((s) => ({
      ...s,
      lists: [{ id, title: title.trim() || 'New list', emoji: icon, budget: toNum(budget), items: [], createdAt: Date.now() }, ...s.lists],
    }));
    setOpen(false);
    setTitle('');
    setBudget('');
    router.push(`/list/${id}`);
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Header title="Buy lists" subtitle="PLAN IT · PRICE IT · TICK IT OFF" />
        {state.lists.length === 0 ? (
          <Empty icon="bag-handle" tint="purple" title="No lists yet" hint="Make a list with a budget and Kahel adds up the prices for you." />
        ) : (
          state.lists.map((l) => {
            const t = listTotals(l);
            const over = t.left < 0;
            return (
              <Card key={l.id} style={{ marginBottom: 12 }} onPress={() => router.push(`/list/${l.id}`)} onLongPress={() => listActions(l, update)}>
                <Row style={{ gap: 12 }}>
                  <IconTile value={l.emoji} size={46} />
                  <View style={{ flex: 1 }}>
                    <T v="h3">{l.title}</T>
                    <T v="small">{l.items.length} items · {t.done} bought</T>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontFamily: fonts.title, fontSize: 16, letterSpacing: -0.3, color: over ? colors.danger : colors.success }}>{money(Math.abs(t.left))}</Text>
                    <T v="small">{over ? 'over budget' : 'left'}</T>
                  </View>
                </Row>
                <View style={{ marginTop: 14, gap: 8 }}>
                  <Progress value={l.budget ? t.total / l.budget : 0} color={over ? colors.danger : undefined} height={6} />
                  <Row style={{ justifyContent: 'space-between' }}>
                    <T v="small">Total {money(t.total)}</T>
                    <T v="small">Budget {money(l.budget)}</T>
                  </Row>
                </View>
              </Card>
            );
          })
        )}
      </Screen>
      <Fab aboveTabs onPress={() => setOpen(true)} />

      <Sheet visible={open} onClose={() => setOpen(false)} title="New buy list">
        <Field label="List name" value={title} onChangeText={setTitle} placeholder="e.g. Groceries, Birthday party" autoFocus />
        <Field label="Budget" value={budget} onChangeText={setBudget} placeholder="2,500" keyboardType="decimal-pad" />
        <T v="label" style={{ marginBottom: 10, marginLeft: 4 }}>Icon</T>
        <IconPicker options={LIST_ICONS} value={icon} onChange={setIcon} />
        <Button title="Create list" icon="checkmark" onPress={create} />
      </Sheet>
    </View>
  );
}
