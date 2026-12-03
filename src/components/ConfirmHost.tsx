import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, glow, gradients, shadow } from '@/theme';
import { haptic, IconTile, Sheen, type IconName } from '@/ui';
import { confirmChannel, type ConfirmRequest } from '@/confirmChannel';

const iconFor = (label: string): IconName =>
  /reset/i.test(label) ? 'refresh' : /remove/i.test(label) ? 'remove-circle' : 'trash';

const native = Platform.OS !== 'web';

/** Kahel-styled "Are you sure?" sheet. Mounted once at the root of the app. */
export function ConfirmHost() {
  const insets = useSafeAreaInsets();
  const [req, setReq] = useState<ConfirmRequest | null>(null);
  const [visible, setVisible] = useState(false);
  const fade = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(
    () =>
      confirmChannel.attach((r) => {
        setReq(r);
        setVisible(true);
      }),
    [],
  );

  useEffect(() => {
    if (!visible) return;
    if (native) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    fade.setValue(0);
    rise.setValue(0);
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: native }),
      Animated.spring(rise, { toValue: 1, damping: 17, stiffness: 210, mass: 0.9, useNativeDriver: native }),
    ]).start();
  }, [visible, fade, rise]);

  const close = (then?: () => void) => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: 170, useNativeDriver: native }),
      Animated.timing(rise, { toValue: 0, duration: 190, easing: Easing.in(Easing.quad), useNativeDriver: native }),
    ]).start(() => {
      setVisible(false);
      then?.();
    });
  };

  if (!req) return null;
  const yes = () => {
    haptic.impact();
    close(req.onYes);
  };

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={() => close()}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(31,20,12,0.42)', opacity: fade }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => close()} accessibilityLabel="Cancel" />
      </Animated.View>

      <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 12, paddingBottom: Math.max(insets.bottom, 12) + 4 }} pointerEvents="box-none">
        <Animated.View
          style={[
            styles.card,
            {
              opacity: fade,
              transform: [
                { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) },
                { scale: rise.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) },
              ],
            },
          ]}
        >
          <IconTile icon={iconFor(req.yesLabel)} tint="red" size={58} />
          <Text style={styles.title}>{req.title}</Text>
          {!!req.message && <Text style={styles.message}>{req.message}</Text>}

          <Pressable onPress={yes} style={({ pressed }) => [styles.yes, glow(colors.danger), pressed && styles.pressed]}>
            <LinearGradient colors={gradients.danger} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <Sheen radius={18} />
            <Ionicons name={iconFor(req.yesLabel)} size={18} color="#fff" />
            <Text style={styles.yesText}>{req.yesLabel}</Text>
          </Pressable>

          <Pressable onPress={() => close()} style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 30,
    paddingTop: 26,
    paddingHorizontal: 20,
    paddingBottom: 14,
    alignItems: 'center',
    ...shadow,
  },
  title: { fontFamily: fonts.titleBold, fontSize: 21, color: colors.text, marginTop: 14, textAlign: 'center', letterSpacing: -0.3 },
  message: { fontFamily: fonts.body, fontSize: 14.5, lineHeight: 20, color: colors.label2, marginTop: 6, textAlign: 'center', paddingHorizontal: 8 },
  yes: {
    marginTop: 22,
    alignSelf: 'stretch',
    height: 54,
    borderRadius: 18,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yesText: { fontFamily: fonts.title, fontSize: 17, color: '#fff' },
  cancel: { marginTop: 8, alignSelf: 'stretch', height: 50, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.fill },
  cancelText: { fontFamily: fonts.title, fontSize: 16, color: colors.text },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
});
