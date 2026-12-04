import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, shadowLg } from '@/theme';
import { haptic } from '@/ui';
import { useStore } from '@/store';
import { actionChannel, type ActionRequest } from '@/actionChannel';
import { AnimatedDog } from './WelcomeBanner';

const native = Platform.OS !== 'web';
const LOAD_MS = 420;

/** Three dots that bounce in turn — the pup's "thinking" loader. */
export function DogDots({ color = colors.primary }: { color?: string }) {
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: native }));
    loop.start();
    return () => loop.stop();
  }, [t]);
  return (
    <View style={{ flexDirection: 'row', gap: 5, height: 14, alignItems: 'flex-end' }}>
      {[0, 1, 2].map((i) => {
        const a = i / 3;
        return (
          <Animated.View
            key={i}
            style={{
              width: 7,
              height: 7,
              borderRadius: 4,
              backgroundColor: color,
              transform: [
                {
                  translateY: t.interpolate({
                    inputRange: [0, a, a + 0.15, a + 0.3, 1],
                    outputRange: [0, 0, -6, 0, 0],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            }}
          />
        );
      })}
    </View>
  );
}

/** Long-press menu: the pup pops up, "fetches" for a beat, then the actions slide in. */
export function ActionHost() {
  const insets = useSafeAreaInsets();
  const { state } = useStore();
  const [req, setReq] = useState<ActionRequest | null>(null);
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [fade] = useState(() => new Animated.Value(0));
  const [rise] = useState(() => new Animated.Value(0));
  const [list] = useState(() => new Animated.Value(0));
  const [hop] = useState(() => new Animated.Value(0));

  useEffect(
    () =>
      actionChannel.attach((r) => {
        setReq(r);
        setLoading(true);
        setVisible(true);
      }),
    [],
  );

  useEffect(() => {
    if (!visible) return;
    if (native) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    fade.setValue(0);
    rise.setValue(0);
    list.setValue(0);
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: native }),
      Animated.spring(rise, { toValue: 1, damping: 16, stiffness: 220, mass: 0.9, useNativeDriver: native }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(hop, { toValue: 1, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: native }),
          Animated.timing(hop, { toValue: 0, duration: 190, easing: Easing.in(Easing.quad), useNativeDriver: native }),
        ]),
        { iterations: 1 },
      ),
    ]).start();
    const id = setTimeout(() => {
      setLoading(false);
      Animated.spring(list, { toValue: 1, damping: 18, stiffness: 240, useNativeDriver: native }).start();
    }, LOAD_MS);
    return () => clearTimeout(id);
  }, [visible, fade, rise, list, hop]);

  const close = (then?: () => void) => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: 160, useNativeDriver: native }),
      Animated.timing(rise, { toValue: 0, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver: native }),
    ]).start(() => {
      setVisible(false);
      // let the modal fully unmount before opening another (e.g. the delete confirm)
      if (then) setTimeout(then, 60);
    });
  };

  if (!req) return null;

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={() => close()}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(31,20,12,0.42)', opacity: fade }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => close()} accessibilityLabel="Close menu" />
      </Animated.View>

      <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 12, paddingBottom: Math.max(insets.bottom, 12) + 4 }} pointerEvents="box-none">
        <Animated.View
          style={{
            opacity: fade,
            transform: [
              { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [70, 0] }) },
              { scale: rise.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) },
            ],
          }}
        >
          {/* The pup peeking over the card */}
          <View style={styles.dogWrap} pointerEvents="none">
            <AnimatedDog breed={state.profile.avatar} size={86} hop={hop} />
          </View>

          <View style={styles.card}>
            <View style={styles.grabber} />
            <Text style={styles.title} numberOfLines={1}>{req.title}</Text>
            {!!req.subtitle && <Text style={styles.subtitle} numberOfLines={1}>{req.subtitle}</Text>}

            {loading ? (
              <View style={styles.loader}>
                <DogDots />
                <Text style={styles.loaderText}>Fetching options…</Text>
              </View>
            ) : (
              <Animated.View
                style={{
                  opacity: list,
                  transform: [{ translateY: list.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
                }}
              >
                <View style={styles.group}>
                  {req.actions.map((a, i) => (
                    <Pressable
                      key={a.label}
                      accessibilityRole="button"
                      onPress={() => {
                        haptic.tap();
                        close(a.onPress);
                      }}
                      style={({ pressed }) => [styles.row, i > 0 && styles.divider, pressed && { backgroundColor: colors.fill }]}
                    >
                      <View style={[styles.icon, { backgroundColor: a.danger ? colors.dangerSoft : colors.primaryTint }]}>
                        <Ionicons name={a.icon} size={18} color={a.danger ? colors.danger : colors.primary} />
                      </View>
                      <Text style={[styles.label, a.danger && { color: colors.danger }]}>{a.label}</Text>
                      <Ionicons name="chevron-forward" size={16} color={colors.chevron} />
                    </Pressable>
                  ))}
                </View>
              </Animated.View>
            )}

            <Pressable onPress={() => close()} style={({ pressed }) => [styles.cancel, pressed && { opacity: 0.8 }]}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dogWrap: { alignItems: 'center', marginBottom: -30, zIndex: 2 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 28,
    paddingTop: 34,
    paddingHorizontal: 14,
    paddingBottom: 12,
    ...shadowLg,
  },
  grabber: { position: 'absolute', top: 8, alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border },
  title: { fontFamily: fonts.title, fontSize: 17, color: colors.text, textAlign: 'center', letterSpacing: -0.3, paddingHorizontal: 12 },
  subtitle: { fontFamily: fonts.body, fontSize: 12.5, color: colors.muted, textAlign: 'center', marginTop: 3, paddingHorizontal: 12 },
  loader: { height: 120, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loaderText: { fontFamily: fonts.body, fontSize: 12.5, color: colors.muted },
  group: { marginTop: 16, borderRadius: 18, backgroundColor: colors.bg, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 12 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  icon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 15, color: colors.text },
  cancel: { marginTop: 10, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.fill },
  cancelText: { fontFamily: fonts.title, fontSize: 15, color: colors.text },
});
