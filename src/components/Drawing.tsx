import { useRef, useState } from 'react';
import { Modal, PanResponder, Platform, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, haptic } from '@/ui';
import { colors, fonts, shadow } from '@/theme';
import type { Stroke } from '@/types';

export const INKS = [colors.text, '#FF7A1A', '#E5484D', '#2F80ED', '#21A366', '#8E5CF7'];
const SIZES = [3, 6, 12];

type Pt = [number, number];
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Smooth a list of points into an SVG path using midpoint quadratic curves. */
function toPath(pts: Pt[]): string {
  if (!pts.length) return '';
  const [x0, y0] = pts[0];
  if (pts.length === 1) return `M${r1(x0)} ${r1(y0)} L${r1(x0 + 0.1)} ${r1(y0 + 0.1)}`;
  let d = `M${r1(x0)} ${r1(y0)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    const [nx, ny] = pts[i + 1];
    d += ` Q${r1(x)} ${r1(y)} ${r1((x + nx) / 2)} ${r1((y + ny) / 2)}`;
  }
  const [lx, ly] = pts[pts.length - 1];
  return d + ` L${r1(lx)} ${r1(ly)}`;
}

/** Read-only drawing, scaled to the width it is given. */
export function DrawingView({
  strokes,
  w,
  h,
  height,
  style,
}: {
  strokes: Stroke[];
  w: number;
  h: number;
  height?: number; // fixed box height (drawing is fitted inside); otherwise keeps its own shape
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[height ? { width: '100%', height } : { width: '100%', aspectRatio: w / h }, style]} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`}>
        {strokes.map((s, i) => (
          <Path key={i} d={s.d} stroke={s.color} strokeWidth={s.width} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        ))}
      </Svg>
    </View>
  );
}

type Saved = { strokes: Stroke[]; w: number; h: number };

/** Full-screen sketch pad. Opens empty, or with an existing drawing to keep editing. */
export function DrawingCanvas({
  visible,
  initial,
  onSave,
  onClose,
}: {
  visible: boolean;
  initial?: Saved | null;
  onSave: (d: Saved) => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      {visible && <Pad initial={initial ?? null} onSave={onSave} onClose={onClose} />}
    </Modal>
  );
}

function Pad({ initial, onSave, onClose }: { initial: Saved | null; onSave: (d: Saved) => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [strokes, setStrokes] = useState<Stroke[]>(initial?.strokes ?? []);
  const [current, setCurrent] = useState<Pt[]>([]);
  const [ink, setInk] = useState(INKS[0]);
  const [size, setSize] = useState(SIZES[1]);
  const [box, setBox] = useState<{ w: number; h: number } | null>(initial ? { w: initial.w, h: initial.h } : null); // drawing units
  const [layoutW, setLayoutW] = useState(1);

  // Values the responder reads (it is created once).
  const live = useRef({ pts: [] as Pt[], scale: 1, ink, size });
  live.current.ink = ink;
  live.current.size = size;
  live.current.scale = box ? box.w / layoutW : 1;

  const point = (e: { nativeEvent: { locationX: number; locationY: number } }): Pt => [
    e.nativeEvent.locationX * live.current.scale,
    e.nativeEvent.locationY * live.current.scale,
  ];

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        live.current.pts = [point(e)];
        setCurrent(live.current.pts);
      },
      onPanResponderMove: (e) => {
        live.current.pts = [...live.current.pts, point(e)];
        setCurrent(live.current.pts);
      },
      onPanResponderRelease: () => {
        const pts = live.current.pts;
        if (pts.length) {
          const { ink: color, size: width, scale } = live.current;
          setStrokes((s) => [...s, { d: toPath(pts), color, width: r1(width * scale) }]);
        }
        live.current.pts = [];
        setCurrent([]);
      },
    }),
  ).current;

  const done = () => {
    if (box && strokes.length) onSave({ strokes, ...box });
    onClose();
  };

  const scale = box ? box.w / layoutW : 1;

  return (
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 12) }}>
        {/* Top bar */}
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 12 }}>
          <Pressable onPress={onClose} hitSlop={10}>
            <Text style={{ fontFamily: fonts.title, fontSize: 16, color: colors.label2 }}>Cancel</Text>
          </Pressable>
          <Text style={{ flex: 1, textAlign: 'center', fontFamily: fonts.title, fontSize: 16.5, color: colors.text }}>Drawing</Text>
          <Button small title="Done" onPress={done} />
        </View>

        {/* Paper */}
        <View style={{ flex: 1, paddingHorizontal: 16, justifyContent: 'center' }}>
          <View
            onLayout={(e) => {
              const { width, height } = e.nativeEvent.layout;
              setLayoutW(width);
              if (!box) setBox({ w: Math.round(width), h: Math.round(height) });
            }}
            style={[
              { backgroundColor: '#fff', borderRadius: 24, overflow: 'hidden' },
              initial ? { width: '100%', aspectRatio: initial.w / initial.h, maxHeight: '100%' } : { flex: 1 },
              shadow,
            ]}
          >
            {box && (
              <Svg width="100%" height="100%" viewBox={`0 0 ${box.w} ${box.h}`} pointerEvents="none">
                {strokes.map((s, i) => (
                  <Path key={i} d={s.d} stroke={s.color} strokeWidth={s.width} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                ))}
                {current.length > 0 && (
                  <Path d={toPath(current)} stroke={ink} strokeWidth={size * scale} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                )}
              </Svg>
            )}
            <View
              {...responder.panHandlers}
              style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, Platform.OS === 'web' && ({ touchAction: 'none', cursor: 'crosshair' } as object)]}
            />
            {strokes.length === 0 && current.length === 0 && (
              <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="brush-outline" size={30} color={colors.border} />
                <Text style={{ fontFamily: fonts.body, color: colors.muted, marginTop: 6 }}>Draw with your finger</Text>
              </View>
            )}
          </View>
        </View>

        {/* Tools */}
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 14, gap: 10 }}>
          {INKS.map((c) => (
            <Pressable
              key={c}
              onPress={() => { haptic.tap(); setInk(c); }}
              hitSlop={4}
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: c,
                borderWidth: 3,
                borderColor: ink === c ? '#fff' : 'transparent',
                ...(ink === c ? { transform: [{ scale: 1.15 }], ...shadow } : null),
              }}
            />
          ))}
          <View style={{ flex: 1 }} />
          <ToolIcon name="arrow-undo" disabled={!strokes.length} onPress={() => setStrokes((s) => s.slice(0, -1))} />
          <ToolIcon name="trash-outline" disabled={!strokes.length} onPress={() => setStrokes([])} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12, gap: 10 }}>
          {SIZES.map((s) => (
            <Pressable
              key={s}
              onPress={() => { haptic.tap(); setSize(s); }}
              style={{
                height: 34,
                paddingHorizontal: 14,
                borderRadius: 17,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: size === s ? colors.primaryTint : colors.fill,
              }}
            >
              <View style={{ width: 22, height: s, borderRadius: s, backgroundColor: size === s ? colors.primary : colors.muted }} />
            </Pressable>
          ))}
        </View>
      </View>
  );
}

function ToolIcon({ name, onPress, disabled }: { name: 'arrow-undo' | 'trash-outline'; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={() => { haptic.tap(); onPress(); }}
      style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1, ...shadow }}
    >
      <Ionicons name={name} size={19} color={colors.text} />
    </Pressable>
  );
}
