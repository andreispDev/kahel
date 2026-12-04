import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { toNum, useMoney } from '@/store';
import { Card, Chip, Field, haptic, Hero, heroText, Row, Sheen, T } from '@/ui';
import { colors, fonts, gradients, shadow } from '@/theme';

/* ---------------- Calculator ---------------- */

/** Evaluates + - × ÷ with correct precedence; no eval(). */
function evaluate(expr: string): number | null {
  if (expr.startsWith('-')) expr = '0' + expr;
  const tokens = expr.match(/\d*\.?\d+|[+\-×÷]/g);
  if (!tokens) return null;
  const nums: number[] = [];
  const ops: string[] = [];
  const prec = (o: string) => (o === '×' || o === '÷' ? 2 : 1);
  const apply = () => {
    const b = nums.pop()!, a = nums.pop()!, o = ops.pop()!;
    nums.push(o === '+' ? a + b : o === '-' ? a - b : o === '×' ? a * b : a / b);
  };
  let expectNum = true;
  for (const t of tokens) {
    if (/[+\-×÷]/.test(t) && !expectNum) {
      while (ops.length && prec(ops[ops.length - 1]) >= prec(t)) apply();
      ops.push(t);
      expectNum = true;
    } else if (!/[+\-×÷]/.test(t)) {
      nums.push(parseFloat(t));
      expectNum = false;
    } else return null;
  }
  if (expectNum) ops.pop();
  while (ops.length && nums.length >= 2) apply();
  const r = nums[0];
  return r === undefined || !isFinite(r) ? null : Math.round(r * 1e10) / 1e10;
}

export function Calculator() {
  const [expr, setExpr] = useState('');
  const result = evaluate(expr);
  const press = (k: string) => {
    if (k === 'C') return setExpr('');
    if (k === '⌫') return setExpr((e) => e.slice(0, -1));
    if (k === '=') return result !== null && setExpr(String(result));
    if (k === '%') return result !== null && setExpr(String(result / 100));
    setExpr((e) => {
      const last = e.slice(-1);
      if (/[+\-×÷]/.test(k) && /[+\-×÷]/.test(last)) return e.slice(0, -1) + k;
      if (/[+×÷]/.test(k) && e === '') return e;
      if (k === '.') {
        const lastNum = e.split(/[+\-×÷]/).pop() ?? '';
        if (lastNum.includes('.')) return e;
      }
      return e + k;
    });
  };
  const keys = ['C', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '00', '0', '.', '='];
  return (
    <View>
      <Card style={{ minHeight: 130, justifyContent: 'flex-end', alignItems: 'flex-end', marginBottom: 16 }}>
        <Text style={{ fontFamily: fonts.titleMedium, fontSize: 20, color: colors.muted }} numberOfLines={2}>{expr || '0'}</Text>
        <Text style={{ fontFamily: fonts.title, fontSize: 40, letterSpacing: -1, color: colors.text }} numberOfLines={1} adjustsFontSizeToFit>
          {result !== null ? result.toLocaleString('en-US', { maximumFractionDigits: 8 }) : '0'}
        </Text>
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
        {keys.map((k) => {
          const op = /[+\-×÷=]/.test(k);
          const fn = ['C', '⌫', '%'].includes(k);
          return (
            <Pressable
              key={k}
              onPress={() => { haptic.tap(); press(k); }}
              style={({ pressed }) => [
                { width: '22.5%', aspectRatio: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: fn ? colors.control : '#fff' },
                shadow,
                pressed && { transform: [{ scale: 0.92 }], opacity: 0.9 },
              ]}
            >
              {op && (
                <>
                  <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
                  <Sheen radius={999} />
                </>
              )}
              <Text style={{ fontFamily: fonts.titleMedium, fontSize: 24, color: op ? '#fff' : fn ? colors.label2 : colors.text }}>{k}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/* ---------------- Split bill ---------------- */
export function SplitBill() {
  const money = useMoney();
  const [total, setTotal] = useState('');
  const [people, setPeople] = useState(2);
  const [tip, setTip] = useState(0);
  const bill = toNum(total);
  const grand = bill * (1 + tip / 100);
  const each = people > 0 ? grand / people : 0;
  return (
    <View>
      <Field label="Bill total" value={total} onChangeText={setTotal} keyboardType="decimal-pad" placeholder="0" style={{ fontSize: 22, fontFamily: fonts.title }} />
      <T v="label" style={{ marginBottom: 8, marginLeft: 4 }}>People</T>
      <Row style={{ marginBottom: 16 }}>
        <Stepper value={people} onChange={(n) => setPeople(Math.max(1, n))} />
      </Row>
      <T v="label" style={{ marginBottom: 8, marginLeft: 4 }}>Tip / service charge</T>
      <Row style={{ marginBottom: 20, flexWrap: 'wrap' }}>
        {[0, 5, 10, 12, 15].map((p) => (
          <Chip key={p} label={`${p}%`} active={tip === p} onPress={() => setTip(p)} />
        ))}
      </Row>
      <ResultCard big={money(Math.round(each * 100) / 100)} label="Each person pays" sub={`Total with tip ${money(Math.round(grand * 100) / 100)}`} />
    </View>
  );
}

/* ---------------- Discount ---------------- */
export function Discount() {
  const money = useMoney();
  const [price, setPrice] = useState('');
  const [pct, setPct] = useState('20');
  const [extra, setExtra] = useState('');
  const p = toNum(price);
  const final = p * (1 - toNum(pct) / 100) * (1 - toNum(extra) / 100);
  return (
    <View>
      <Field label="Original price" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="0" style={{ fontSize: 22, fontFamily: fonts.title }} />
      <T v="label" style={{ marginBottom: 8, marginLeft: 4 }}>Discount</T>
      <Row style={{ marginBottom: 10, flexWrap: 'wrap' }}>
        {['10', '20', '30', '50', '70'].map((v) => (
          <Chip key={v} label={`${v}%`} active={pct === v} onPress={() => setPct(v)} />
        ))}
      </Row>
      <Row>
        <View style={{ flex: 1 }}><Field label="Custom %" value={pct} onChangeText={setPct} keyboardType="decimal-pad" /></View>
        <View style={{ flex: 1 }}><Field label="Extra % off" value={extra} onChangeText={setExtra} keyboardType="decimal-pad" placeholder="0" /></View>
      </Row>
      <ResultCard big={money(Math.round(final * 100) / 100)} label="You pay" sub={`You save ${money(Math.round((p - final) * 100) / 100)} 🎉`} />
    </View>
  );
}

/* ---------------- Converter ---------------- */
type Unit = { name: string; to: (v: number) => number; from: (v: number) => number };
const lin = (name: string, f: number): Unit => ({ name, to: (v) => v * f, from: (v) => v / f });
const groups: Record<string, Unit[]> = {
  Length: [lin('cm', 1), lin('m', 100), lin('in', 2.54), lin('ft', 30.48), lin('km', 100000), lin('mi', 160934.4)],
  Weight: [lin('kg', 1), lin('g', 0.001), lin('lb', 0.45359237), lin('oz', 0.0283495)],
  Volume: [lin('L', 1), lin('ml', 0.001), lin('cup', 0.24), lin('tbsp', 0.015), lin('gal', 3.78541)],
  Temp: [
    { name: '°C', to: (v) => v, from: (v) => v },
    { name: '°F', to: (v) => ((v - 32) * 5) / 9, from: (v) => (v * 9) / 5 + 32 },
  ],
};

export function Converter() {
  const [g, setG] = useState('Length');
  const [val, setVal] = useState('1');
  const [from, setFrom] = useState(0);
  const units = groups[g];
  const base = units[from].to(toNum(val));
  return (
    <View>
      <Row style={{ marginBottom: 16, flexWrap: 'wrap' }}>
        {Object.keys(groups).map((k) => (
          <Chip key={k} label={k} active={g === k} onPress={() => { setG(k); setFrom(0); }} />
        ))}
      </Row>
      <Field label="Value" value={val} onChangeText={setVal} keyboardType="decimal-pad" style={{ fontSize: 22, fontFamily: fonts.title }} />
      <T v="label" style={{ marginBottom: 8, marginLeft: 4 }}>From</T>
      <Row style={{ marginBottom: 16, flexWrap: 'wrap' }}>
        {units.map((u, i) => (
          <Chip key={u.name} label={u.name} active={from === i} onPress={() => setFrom(i)} />
        ))}
      </Row>
      {units.map((u, i) =>
        i === from ? null : (
          <Card key={u.name} style={{ marginBottom: 8, padding: 14 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="h3">{u.name}</T>
              <T v="h2" style={{ color: colors.primaryDark }}>{(Math.round(u.from(base) * 10000) / 10000).toLocaleString('en-US')}</T>
            </Row>
          </Card>
        ),
      )}
    </View>
  );
}

/* ---------------- Shared bits ---------------- */
export function Stepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const btn = (label: string, d: number) => {
    const plus = d > 0;
    return (
      <Pressable
        onPress={() => { haptic.tap(); onChange(value + d); }}
        style={({ pressed }) => [
          { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.control },
          pressed && { transform: [{ scale: 0.92 }] },
        ]}
      >
        {plus && (
          <>
            <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <Sheen radius={26} />
          </>
        )}
        <Text style={{ fontFamily: fonts.title, fontSize: 22, color: plus ? '#fff' : colors.label2 }}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <Row style={{ gap: 16 }}>
      {btn('−', -1)}
      <Text style={{ fontFamily: fonts.title, fontSize: 26, color: colors.text, minWidth: 40, textAlign: 'center' }}>{value}</Text>
      {btn('+', 1)}
    </Row>
  );
}

function ResultCard({ big, label, sub }: { big: string; label: string; sub: string }) {
  return (
    <Hero style={{ alignItems: 'center' }}>
      <Text style={heroText.label}>{label}</Text>
      <Text style={heroText.amount} numberOfLines={1} adjustsFontSizeToFit>{big}</Text>
      <Text style={{ fontFamily: fonts.bodyBold, color: 'rgba(255,255,255,0.85)', marginTop: 2 }}>{sub}</Text>
    </Hero>
  );
}
