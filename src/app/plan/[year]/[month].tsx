import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { toNum, uid, useMoney, useStore } from '@/store';
import { Button, Card, Chip, confirm, Empty, Field, haptic, IconBtn, IconName, IconTile, NavBar, Row, Screen, Sheen, Sheet, T } from '@/ui';
import { showActions } from '@/actionChannel';
import { breakdownGroups, PlanBreakdown } from '@/components/PlanBreakdown';
import { colors, fonts, gradients, shadowLg } from '@/theme';
import { emptyAdjust, GROUPS, monthIsCustom, MONTHS, MONTHS_SHORT, resolveMonth, ResolvedLine, summarize } from '@/yearplan';
import type { MonthAdjust, PlanGroup, PlanLine, YearPlan } from '@/types';

type LineDraft = {
  mode: 'usual' | 'month' | 'extra' | 'newUsual' | 'newExtra';
  id?: string;
  name: string;
  amount: string;
  group: PlanGroup;
  line?: ResolvedLine;
};

export default function PlanMonth() {
  const params = useLocalSearchParams<{ year: string; month: string }>();
  const year = Number(params.year);
  const isUsual = params.month === 'all';
  const m = isUsual ? -1 : Math.min(11, Math.max(0, Number(params.month) || 0));
  const { state, update } = useStore();
  const money = useMoney();
  const [draft, setDraft] = useState<LineDraft | null>(null);
  const [incomeDraft, setIncomeDraft] = useState<string | null>(null);
  const chipsRef = useRef<ScrollViewInstance>(null);

  const plan = state.yearPlans.find((p) => p.year === year);

  useEffect(() => {
    // Keep the selected month chip in view.
    chipsRef.current?.scrollTo({ x: Math.max(0, (m + 1) * 64 - 120), animated: true });
  }, [m]);

  if (!plan) {
    return (
      <Screen edges={['top', 'bottom']}>
        <IconBtn name="chevron-back" onPress={() => router.back()} />
        <Empty icon="help-circle" tint="gray" title={`No ${year} plan`} />
      </Screen>
    );
  }

  const monthName = isUsual ? 'Usual month' : MONTHS[m];
  const resolved = isUsual
    ? { income: plan.income, incomeChanged: false, lines: plan.lines.map((l) => ({ ...l, usual: l.amount, changed: false, skipped: false, extra: false })), adj: emptyAdjust() }
    : resolveMonth(plan, m);
  const sum = summarize(resolved.income, resolved.lines);
  const custom = !isUsual && monthIsCustom(plan, m);

  /* ---------- updates ---------- */
  const patchPlan = (fn: (p: YearPlan) => YearPlan) =>
    update((s) => ({ ...s, yearPlans: s.yearPlans.map((p) => (p.id === plan.id ? fn(p) : p)) }));

  const patchMonth = (fn: (a: MonthAdjust) => MonthAdjust) =>
    patchPlan((p) => {
      const next = fn(p.months[String(m)] ?? emptyAdjust());
      const months = { ...p.months, [String(m)]: next };
      return { ...p, months };
    });

  const go = (to: number | 'all') => router.setParams({ month: String(to) });

  const saveDraft = (scope: 'this' | 'all') => {
    if (!draft) return;
    const amount = toNum(draft.amount);
    const name = draft.name.trim() || 'Untitled';
    switch (draft.mode) {
      case 'newUsual':
        patchPlan((p) => ({ ...p, lines: [...p.lines, { id: uid(), name, amount, group: draft.group }] }));
        break;
      case 'usual':
        patchPlan((p) => ({ ...p, lines: p.lines.map((l) => (l.id === draft.id ? { ...l, name, amount, group: draft.group } : l)) }));
        break;
      case 'newExtra':
        patchMonth((a) => ({ ...a, extras: [...a.extras, { id: uid(), name, amount, group: draft.group }] }));
        break;
      case 'extra':
        patchMonth((a) => ({ ...a, extras: a.extras.map((e) => (e.id === draft.id ? { ...e, name, amount, group: draft.group } : e)) }));
        break;
      case 'month': {
        const id = draft.id!;
        if (scope === 'all') {
          // Change the usual amount and drop this month's own value.
          patchPlan((p) => {
            const a = { ...(p.months[String(m)] ?? emptyAdjust()) };
            const amounts = { ...a.amounts };
            delete amounts[id];
            return {
              ...p,
              lines: p.lines.map((l) => (l.id === id ? { ...l, amount } : l)),
              months: { ...p.months, [String(m)]: { ...a, amounts, skip: a.skip.filter((x) => x !== id) } },
            };
          });
        } else {
          patchMonth((a) => {
            const amounts = { ...a.amounts };
            if (amount === draft.line?.usual) delete amounts[id];
            else amounts[id] = amount;
            return { ...a, amounts, skip: a.skip.filter((x) => x !== id) };
          });
        }
        break;
      }
    }
    setDraft(null);
  };

  const resetLine = (id: string) =>
    patchMonth((a) => {
      const amounts = { ...a.amounts };
      delete amounts[id];
      return { ...a, amounts, skip: a.skip.filter((x) => x !== id) };
    });

  const toggleSkip = (id: string) =>
    patchMonth((a) => ({ ...a, skip: a.skip.includes(id) ? a.skip.filter((x) => x !== id) : [...a.skip, id] }));

  const saveIncome = (scope: 'this' | 'all') => {
    const v = toNum(incomeDraft ?? '');
    if (isUsual || scope === 'all') {
      patchPlan((p) => {
        const months = { ...p.months };
        if (!isUsual && months[String(m)]) months[String(m)] = { ...months[String(m)], income: undefined };
        return { ...p, income: v, months };
      });
    } else {
      patchMonth((a) => ({ ...a, income: v === plan.income ? undefined : v }));
    }
    setIncomeDraft(null);
  };

  const removeLine = (l: ResolvedLine) =>
    confirm(`Remove ${l.name}?`, isUsual ? 'It will be removed from every month.' : `It will be removed from ${MONTHS[m]}.`, () => {
      if (isUsual) patchPlan((p) => ({ ...p, lines: p.lines.filter((x: PlanLine) => x.id !== l.id) }));
      else patchMonth((a) => ({ ...a, extras: a.extras.filter((e) => e.id !== l.id) }));
    }, 'Remove');

  const lineActions = (l: ResolvedLine) => {
    haptic.impact();
    const monthLine = !isUsual && !l.extra;
    showActions({
      title: l.name,
      subtitle: `${money(l.amount)} · ${isUsual ? 'every month' : MONTHS[m]}`,
      actions: [
        { label: 'Edit', icon: 'create-outline', onPress: () => openLine(l) },
        ...(monthLine
          ? [{ label: l.skipped ? `Include in ${MONTHS[m]}` : `Skip in ${MONTHS[m]}`, icon: (l.skipped ? 'add-circle-outline' : 'remove-circle-outline') as IconName, onPress: () => toggleSkip(l.id) }]
          : []),
        ...(monthLine && l.changed ? [{ label: `Back to usual (${money(l.usual)})`, icon: 'refresh' as IconName, onPress: () => resetLine(l.id) }] : []),
        ...(!monthLine ? [{ label: 'Remove', icon: 'trash-outline' as IconName, danger: true, onPress: () => removeLine(l) }] : []),
      ],
    });
  };

  const openLine = (l: ResolvedLine) => {
    if (isUsual) return setDraft({ mode: 'usual', id: l.id, name: l.name, amount: String(l.amount || ''), group: l.group });
    if (l.extra) return setDraft({ mode: 'extra', id: l.id, name: l.name, amount: String(l.amount || ''), group: l.group });
    setDraft({ mode: 'month', id: l.id, name: l.name, amount: String((l.skipped ? l.usual : l.amount) || ''), group: l.group, line: l });
  };

  const short = isUsual ? '' : MONTHS_SHORT[m];
  const sheetTitle =
    draft?.mode === 'newUsual' ? 'Add to every month'
    : draft?.mode === 'newExtra' ? `One-time item for ${short}`
    : draft?.mode === 'month' ? `${draft.name} · ${short}`
    : 'Edit item';

  /* ---------- UI ---------- */
  const footer = (
    <View style={[{ marginHorizontal: 14, marginBottom: 10, borderRadius: 22 }, shadowLg]}>
      <LinearGradient colors={gradients.dark} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 16, flexDirection: 'row', overflow: 'hidden' }}>
        <Sheen radius={22} strength={0.35} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.bodyBold, color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>Take-home</Text>
          <Text style={{ fontFamily: fonts.title, color: '#fff', fontSize: 18, letterSpacing: -0.3 }}>{money(sum.net)}</Text>
        </View>
        <View style={{ width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 12 }} />
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Text style={{ fontFamily: fonts.bodyBold, color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>{sum.left < 0 ? 'Short by' : 'Free money'}</Text>
          <Text style={{ fontFamily: fonts.title, color: sum.left < 0 ? '#FF9A8F' : '#7FE6AE', fontSize: 18, letterSpacing: -0.3 }}>{money(Math.abs(sum.left))}</Text>
        </View>
      </LinearGradient>
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <Screen edges={['top', 'bottom']} footer={footer}>
        {/* Header with quick month arrows */}
        <NavBar
          title={monthName}
          subtitle={String(year)}
          backIcon="close"
          onBack={() => (router.canGoBack() ? router.back() : router.replace({ pathname: '/budget', params: { view: 'year' } }))}
          right={!isUsual ? (
            <Row style={{ gap: 6 }}>
              <IconBtn name="chevron-back" onPress={() => go(m === 0 ? 11 : m - 1)} />
              <IconBtn name="chevron-forward" onPress={() => go(m === 11 ? 0 : m + 1)} />
            </Row>
          ) : undefined}
        />

        {/* Jump to any month */}
        <ScrollView ref={chipsRef} horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18, marginBottom: 14 }} contentContainerStyle={{ paddingHorizontal: 18, paddingVertical: 6, gap: 8 }}>
          <Chip label="Usual" icon="repeat" active={isUsual} onPress={() => go('all')} />
          {MONTHS_SHORT.map((s, i) => (
            <Chip key={s} label={monthIsCustom(plan, i) ? `${s} •` : s} active={m === i} onPress={() => go(i)} />
          ))}
        </ScrollView>

        {/* What this screen does */}
        {isUsual ? (
          <Hint icon="repeat" color={colors.primary} bg={colors.primaryTint}>
            Set this once. It’s used for all 12 months. Changes here update every month that you haven’t changed yourself.
          </Hint>
        ) : custom ? (
          <Hint icon="color-wand" color="#B7791F" bg="#FFF4C2" action={{ label: 'Reset', onPress: () =>
            confirm(`Reset ${MONTHS[m]}?`, 'It will go back to your usual month.', () =>
              patchPlan((p) => { const months = { ...p.months }; delete months[String(m)]; return { ...p, months }; }), 'Reset') }}>
            {MONTHS[m]} is different from your usual month.
          </Hint>
        ) : (
          <Hint icon="checkmark-circle" color={colors.success} bg={colors.successSoft}>
            Same as your usual month. Tap any amount to change it for {MONTHS[m]} only.
          </Hint>
        )}

        {/* Income */}
        <Card style={{ marginTop: 12 }} onPress={() => setIncomeDraft(String(resolved.income || ''))}>
          <Row>
            <IconTile icon="briefcase" tint="teal" size={40} />
            <View style={{ flex: 1 }}>
              <T v="h3">Monthly income</T>
              {resolved.incomeChanged ? <T v="small">Usually {money(plan.income)}</T> : <T v="small">Before deductions</T>}
            </View>
            <T v="h2" style={{ color: colors.primaryDark }}>{money(resolved.income)}</T>
          </Row>
        </Card>

        {/* Groups */}
        {GROUPS.map((g) => {
          const lines = resolved.lines.filter((l) => l.group === g.key);
          const subtotal = lines.reduce((a, l) => a + l.amount, 0);
          return (
            <View key={g.key} style={{ marginTop: 18 }}>
              <Row style={{ marginBottom: 8 }}>
                <IconTile icon={g.icon} tint={g.tint} size={26} />
                <T v="h3" style={{ flex: 1 }}>{g.label}</T>
                <T v="h3" style={{ color: colors.muted }}>{money(subtotal)}</T>
              </Row>
              <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
                {lines.length === 0 && <T v="small" style={{ paddingVertical: 12 }}>{g.hint}</T>}
                {lines.map((l, i) => (
                  <Pressable key={l.id} onPress={() => openLine(l)} onLongPress={() => lineActions(l)} delayLongPress={350} style={({ pressed }) => [{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }, pressed && { opacity: 0.6 }]}>
                    <Row>
                      <View style={{ flex: 1 }}>
                        <T style={l.skipped ? { color: colors.muted, textDecorationLine: 'line-through' } : undefined}>{l.name}</T>
                        {l.extra && <Badge text="one-time" color="#7C5CD6" bg="#EBDDFF" />}
                        {l.changed && <Badge text={`usually ${money(l.usual)}`} color="#B7791F" bg="#FFF4C2" />}
                        {l.skipped && <Badge text="skipped this month" color={colors.muted} bg={colors.fill} />}
                      </View>
                      <T v="h3" style={l.skipped ? { color: colors.muted } : undefined}>{money(l.amount)}</T>
                      <Ionicons name="chevron-forward" size={16} color={colors.chevron} />
                    </Row>
                  </Pressable>
                ))}
              </Card>
              <Pressable
                onPress={() => setDraft({ mode: isUsual ? 'newUsual' : 'newExtra', name: '', amount: '', group: g.key })}
                style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 4 }, pressed && { opacity: 0.6 }]}
              >
                <Ionicons name="add-circle" size={20} color={colors.primary} />
                <Text style={{ fontFamily: fonts.title, color: colors.primary }}>
                  {isUsual
                    ? `Add to ${g.label.toLowerCase()}`
                    : `Add one-time ${g.oneTime}`}
                </Text>
              </Pressable>
            </View>
          );
        })}

        {/* Breakdown — same layout as the whole-year card */}
        <T v="h3" style={{ marginTop: 14, marginBottom: 8 }}>The math</T>
        <PlanBreakdown
          breed={state.profile.avatar}
          kicker={isUsual ? 'math · usual month' : `math · ${MONTHS[m]}`}
          gross={sum.gross}
          net={sum.net}
          left={sum.left}
          groups={breakdownGroups(resolved.lines)}
          money={money}
        />
      </Screen>

      {/* Item sheet */}
      <Sheet visible={!!draft} onClose={() => setDraft(null)} title={sheetTitle}>
        {draft && (
          <>
            {draft.mode !== 'month' && (
              <Field label="Name" value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} placeholder="e.g. Birthday gift" autoFocus={draft.mode.startsWith('new')} />
            )}
            <Field
              label={draft.mode === 'month' ? `Amount in ${MONTHS[m]}` : 'Amount per month'}
              value={draft.amount}
              onChangeText={(amount) => setDraft({ ...draft, amount })}
              keyboardType="decimal-pad"
              placeholder="0"
              autoFocus={draft.mode === 'month'}
              style={{ fontSize: 21, fontFamily: fonts.title }}
            />
            {draft.mode !== 'month' && (
              <Row style={{ flexWrap: 'wrap', marginBottom: 14 }}>
                {GROUPS.map((g) => (
                  <Chip key={g.key} icon={g.icon} label={g.label} active={draft.group === g.key} onPress={() => setDraft({ ...draft, group: g.key })} />
                ))}
              </Row>
            )}

            {draft.mode === 'month' ? (
              <View style={{ gap: 8 }}>
                <Button title={`Save for ${MONTHS[m]} only`} icon="checkmark" onPress={() => saveDraft('this')} />
                <Button title="Save for every month" icon="repeat" variant="soft" onPress={() => saveDraft('all')} />
                {draft.line?.changed && (
                  <Button title={`Back to usual (${money(draft.line.usual)})`} variant="ghost" icon="refresh" onPress={() => { resetLine(draft.id!); setDraft(null); }} />
                )}
                <Button
                  title={draft.line?.skipped ? `Include in ${MONTHS[m]} again` : `Skip in ${MONTHS[m]}`}
                  variant="ghost"
                  icon={draft.line?.skipped ? 'add-circle-outline' : 'remove-circle-outline'}
                  onPress={() => { toggleSkip(draft.id!); setDraft(null); }}
                />
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                <Button title="Save" icon="checkmark" onPress={() => saveDraft('this')} />
                {(draft.mode === 'usual' || draft.mode === 'extra') && (
                  <Button
                    title="Remove"
                    variant="ghost"
                    icon="trash-outline"
                    onPress={() => {
                      const id = draft.id!;
                      const name = draft.name;
                      setDraft(null);
                      confirm(`Remove ${name}?`, draft.mode === 'usual' ? 'It will be removed from every month.' : `It will be removed from ${MONTHS[m]}.`, () => {
                        if (draft.mode === 'usual') patchPlan((p) => ({ ...p, lines: p.lines.filter((l: PlanLine) => l.id !== id) }));
                        else patchMonth((a) => ({ ...a, extras: a.extras.filter((e) => e.id !== id) }));
                      }, 'Remove');
                    }}
                  />
                )}
              </View>
            )}
          </>
        )}
      </Sheet>

      {/* Income sheet */}
      <Sheet visible={incomeDraft !== null} onClose={() => setIncomeDraft(null)} title={isUsual ? 'Usual monthly income' : `Income in ${MONTHS[m]}`}>
        <Field label="Amount before deductions" value={incomeDraft ?? ''} onChangeText={setIncomeDraft} keyboardType="decimal-pad" autoFocus placeholder="40,000" style={{ fontSize: 21, fontFamily: fonts.title }} />
        {isUsual ? (
          <Button title="Save" icon="checkmark" onPress={() => saveIncome('all')} />
        ) : (
          <View style={{ gap: 8 }}>
            <Button title={`Save for ${MONTHS[m]} only`} icon="checkmark" onPress={() => saveIncome('this')} />
            <Button title="Save for every month" icon="repeat" variant="soft" onPress={() => saveIncome('all')} />
          </View>
        )}
      </Sheet>
    </View>
  );
}

function Hint({ icon, color, bg, children, action }: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  bg: string;
  children: React.ReactNode;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <Row style={{ backgroundColor: bg, padding: 12, borderRadius: 16, alignItems: 'flex-start' }}>
      <Ionicons name={icon} size={18} color={color} style={{ marginTop: 2 }} />
      <T v="small" style={{ flex: 1, color: colors.text }}>{children}</T>
      {action && (
        <Pressable onPress={action.onPress} hitSlop={8}>
          <Text style={{ fontFamily: fonts.title, color }}>{action.label}</Text>
        </Pressable>
      )}
    </Row>
  );
}

function Badge({ text, color, bg }: { text: string; color: string; bg: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: bg, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2, marginTop: 4 }}>
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color }}>{text}</Text>
    </View>
  );
}

