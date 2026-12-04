import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/theme';
import { KahelLogo } from './KahelLogo';

const native = Platform.OS !== 'web';
const SIZE = 160; // same as imageWidth of the native splash in app.json, so the hand-off is seamless

/**
 * Picks up where the native splash leaves off (orange screen, white fruit):
 * the fruit squashes and bounces, its leaf waves, the name fades in,
 * then the fruit zooms toward you and the orange melts away into the app.
 */
export function AnimatedSplash({ onDone }: { onDone: () => void }) {
  const [bounce] = useState(() => new Animated.Value(0));
  const [leaf] = useState(() => new Animated.Value(0));
  const [word] = useState(() => new Animated.Value(0));
  const [out] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((still) => {
        if (cancelled) return;
        if (still) {
          Animated.timing(out, { toValue: 1, duration: 250, useNativeDriver: native }).start(onDone);
          return;
        }
        Animated.sequence([
          Animated.parallel([
            // squash → pop → settle
            Animated.sequence([
              Animated.timing(bounce, { toValue: -1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: native }),
              Animated.spring(bounce, { toValue: 0, damping: 6, stiffness: 180, mass: 0.7, useNativeDriver: native }),
            ]),
            // leaf waves hello
            Animated.sequence([
              Animated.delay(120),
              Animated.timing(leaf, { toValue: 1, duration: 160, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
              Animated.timing(leaf, { toValue: -1, duration: 200, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
              Animated.timing(leaf, { toValue: 0.6, duration: 180, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
              Animated.timing(leaf, { toValue: 0, duration: 160, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
            ]),
            Animated.sequence([
              Animated.delay(220),
              Animated.timing(word, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
            ]),
          ]),
          Animated.delay(260),
          Animated.timing(out, { toValue: 1, duration: 480, easing: Easing.in(Easing.cubic), useNativeDriver: native }),
        ]).start(onDone);
      });
    return () => {
      cancelled = true;
    };
  }, [bounce, leaf, word, out, onDone]);

  const scaleX = bounce.interpolate({ inputRange: [-1, 0, 1], outputRange: [1.12, 1, 0.94] });
  const scaleY = bounce.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.86, 1, 1.08] });
  const zoom = out.interpolate({ inputRange: [0, 1], outputRange: [1, 7] });

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.root, { opacity: out.interpolate({ inputRange: [0, 0.55, 1], outputRange: [1, 1, 0] }) }]}
    >
      <Animated.View style={{ transform: [{ scale: zoom }] }}>
        <Animated.View style={{ width: SIZE, height: SIZE, transformOrigin: 'center bottom', transform: [{ scaleX }, { scaleY }] }}>
          <KahelLogo size={SIZE} leaf={false} />
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                transformOrigin: '49.8% 28.7%', // base of the stem
                transform: [{ rotate: leaf.interpolate({ inputRange: [-1, 1], outputRange: ['-14deg', '14deg'] }) }],
              },
            ]}
          >
            <KahelLogo size={SIZE} body={false} />
          </Animated.View>
        </Animated.View>
      </Animated.View>

      <View style={styles.wordWrap}>
        <Animated.Text
          style={[
            styles.word,
            {
              opacity: Animated.multiply(word, out.interpolate({ inputRange: [0, 0.3], outputRange: [1, 0], extrapolate: 'clamp' })),
              transform: [{ translateY: word.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
            },
          ]}
        >
          Kahel
        </Animated.Text>
        <Animated.View style={{ opacity: Animated.multiply(word, 0.85) }}>
          <Text style={styles.tag}>Budget · Notes · Lists</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  wordWrap: { position: 'absolute', top: '50%', marginTop: SIZE / 2 + 14, alignItems: 'center' },
  word: { fontFamily: fonts.titleBold, fontSize: 30, color: '#fff', letterSpacing: -0.8 },
  tag: { fontFamily: fonts.body, fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
});
