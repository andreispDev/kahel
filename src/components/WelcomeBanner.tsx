import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { colors, fonts, radius, shadow } from '@/theme';
import { haptic } from '@/ui';
import { BREEDS, DogEyes, DogFace, type Breed } from './DogAvatar';

const native = Platform.OS !== 'web';

/** A little sitting dog that wags, breathes, tilts its head and blinks. Tap it for a hop. */
export function AnimatedDog({ breed = 'shiba', size = 104, hop }: { breed?: Breed; size?: number; hop?: Animated.Value }) {
  const b = BREEDS[breed] ?? BREEDS.shiba;
  const [wag] = useState(() => new Animated.Value(0));
  const [sway] = useState(() => new Animated.Value(0));
  const [blink] = useState(() => new Animated.Value(1));
  const [still, setStill] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {});
  }, []);

  useEffect(() => {
    if (still) return;
    const ease = Easing.inOut(Easing.sin);
    const loops = [
      Animated.loop(
        Animated.sequence([
          Animated.timing(wag, { toValue: 1, duration: 220, easing: ease, useNativeDriver: native }),
          Animated.timing(wag, { toValue: -1, duration: 220, easing: ease, useNativeDriver: native }),
        ]),
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(sway, { toValue: 1, duration: 1700, easing: ease, useNativeDriver: native }),
          Animated.timing(sway, { toValue: -1, duration: 1700, easing: ease, useNativeDriver: native }),
        ]),
      ),
      Animated.loop(
        Animated.sequence([
          Animated.delay(2600),
          Animated.timing(blink, { toValue: 0.1, duration: 70, useNativeDriver: native }),
          Animated.timing(blink, { toValue: 1, duration: 110, useNativeDriver: native }),
          Animated.delay(180),
          Animated.timing(blink, { toValue: 0.1, duration: 70, useNativeDriver: native }),
          Animated.timing(blink, { toValue: 1, duration: 110, useNativeDriver: native }),
        ]),
      ),
    ];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [still, wag, sway, blink]);

  const s = size / 100; // everything below is laid out on a 100×100 grid
  const head = 70 * s;
  const lift = hop ? hop.interpolate({ inputRange: [0, 1], outputRange: [0, -14 * s] }) : 0;

  return (
    <Animated.View style={{ width: size, height: size, transform: [{ translateY: lift }] }} pointerEvents="none">
      {/* Tail — rotates around its base */}
      <Animated.View
        style={{
          position: 'absolute',
          left: 68 * s,
          top: 60 * s,
          width: 30 * s,
          height: 30 * s,
          transformOrigin: 'left bottom',
          transform: [{ rotate: wag.interpolate({ inputRange: [-1, 1], outputRange: ['-16deg', '20deg'] }) }],
        }}
      >
        <Svg width="100%" height="100%" viewBox="0 0 30 30">
          <Path d="M2 28 Q6 12 18 6 Q26 2 25 9 Q23 14 14 17 Q8 20 7 28 Z" fill={b.coat} />
          <Path d="M18 6 Q26 2 25 9 Q22 8 18 6 Z" fill={b.muzzle} />
        </Svg>
      </Animated.View>

      {/* Body, belly and front paws */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transformOrigin: 'center bottom', transform: [{ scaleY: sway.interpolate({ inputRange: [-1, 0, 1], outputRange: [1, 1.025, 1] }) }] },
        ]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          <Path d="M27 96 Q24 70 36 60 Q50 52 64 60 Q76 70 73 96 Z" fill={b.coat} />
          <Ellipse cx={50} cy={78} rx={11} ry={13} fill={b.muzzle} />
          <KahelTee />
          <Ellipse cx={40} cy={96} rx={8} ry={4.5} fill={b.coat} />
          <Ellipse cx={60} cy={96} rx={8} ry={4.5} fill={b.coat} />
          <Ellipse cx={40} cy={97} rx={5} ry={2.4} fill={b.muzzle} opacity={0.8} />
          <Ellipse cx={60} cy={97} rx={5} ry={2.4} fill={b.muzzle} opacity={0.8} />
        </Svg>
      </Animated.View>

      {/* Head — gentle tilt and bob, with eyes that blink */}
      <Animated.View
        style={{
          position: 'absolute',
          left: (size - head) / 2,
          top: 6 * s,
          width: head,
          height: head,
          transformOrigin: 'center bottom',
          transform: [
            { translateY: sway.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, -1.2 * s, 0] }) },
            { rotate: sway.interpolate({ inputRange: [-1, 1], outputRange: ['-6deg', '6deg'] }) },
          ],
        }}
      >
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          <DogFace breed={breed} eyes={false} />
        </Svg>
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: '50% 58%', transform: [{ scaleY: blink }] }]}>
          <Svg width="100%" height="100%" viewBox="0 0 100 100">
            <DogEyes />
          </Svg>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

/** An orange Kahel jersey with a white orange-fruit badge (drawn on the 100×100 dog grid). */
function KahelTee() {
  const J = '#FF6A1F';
  const D = '#DD4F0D';
  return (
    <G>
      {/* sleeves with white trim */}
      <Path d="M34 61 L24 69 Q23 72 26 74 L31 76 Z" fill={J} stroke={D} strokeWidth={0.8} strokeLinejoin="round" />
      <Path d="M66 61 L76 69 Q77 72 74 74 L69 76 Z" fill={J} stroke={D} strokeWidth={0.8} strokeLinejoin="round" />
      <Path d="M24.4 70.6 L30.4 75.2" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M75.6 70.6 L69.6 75.2" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" />
      {/* body */}
      <Path d="M34 61 Q50 55 66 61 L70 72 L70.5 88 Q50 93 29.5 88 L30 72 Z" fill={J} stroke={D} strokeWidth={0.8} strokeLinejoin="round" />
      {/* side panels + hem stripe */}
      <Path d="M30 72 L31.5 72 L31.5 88.3 L29.5 88 Z" fill="#fff" opacity={0.9} />
      <Path d="M70 72 L68.5 72 L68.5 88.3 L70.5 88 Z" fill="#fff" opacity={0.9} />
      <Path d="M29.5 85 Q50 90 70.5 85" stroke="#fff" strokeWidth={1.6} fill="none" />
      {/* white orange-fruit badge */}
      <Circle cx={50} cy={76.5} r={6} fill="#fff" />
      <Circle cx={48.2} cy={74.8} r={1.5} fill={J} opacity={0.25} />
      <Path d="M50 70.6 Q50.6 69 51.6 68.4" stroke="#fff" strokeWidth={1.2} strokeLinecap="round" fill="none" />
      <Path d="M51.2 69.3 Q55.4 67 57.2 69.8 Q53.6 72 51.2 69.3 Z" fill="#fff" />
    </G>
  );
}

/** Home welcome card: the user's pup with a rotating, friendly tip. */
export function WelcomeBanner({ breed = 'shiba', tips }: { breed?: Breed; tips: string[] }) {
  const [i, setI] = useState(0);
  const [hop] = useState(() => new Animated.Value(0));
  const [fade] = useState(() => new Animated.Value(1));
  const name = (BREEDS[breed] ?? BREEDS.shiba).name;
  const tip = tips.length ? tips[i % tips.length] : 'Woof! Have a great day.';

  const next = () => {
    haptic.tap();
    Animated.sequence([
      Animated.timing(hop, { toValue: 1, duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: native }),
      Animated.spring(hop, { toValue: 0, damping: 7, stiffness: 260, useNativeDriver: native }),
    ]).start();
    Animated.timing(fade, { toValue: 0, duration: 120, useNativeDriver: native }).start(() => {
      setI((n) => n + 1);
      Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: native }).start();
    });
  };

  return (
    <Pressable
      onPress={next}
      accessibilityRole="button"
      accessibilityLabel={`${name} says: ${tip}. Tap for another tip.`}
      style={({ pressed }) => [styles.wrap, pressed && { transform: [{ scale: 0.985 }] }]}
    >
      <LinearGradient colors={['#FFE6D3', '#FFF4EC']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.glow} />
      <View style={styles.text}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{name} says</Text>
        </View>
        <Animated.Text style={[styles.tip, { opacity: fade }]} numberOfLines={3}>
          {tip}
        </Animated.Text>
        <Text style={styles.hint}>Tap for another tip</Text>
      </View>
      <View style={styles.dog}>
        <View style={styles.shadowBlob} />
        <AnimatedDog breed={breed} size={100} hop={hop} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'flex-end',
    minHeight: 120,
    marginBottom: 16,
    paddingLeft: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,106,31,0.18)',
    ...shadow,
  },
  glow: {
    position: 'absolute',
    right: -30,
    top: -40,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  text: { flex: 1, paddingVertical: 16, paddingRight: 4, alignSelf: 'center' },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,106,31,0.25)',
  },
  badgeText: { fontFamily: fonts.bodyBold, fontSize: 10.5, letterSpacing: 0.5, color: colors.primaryDark, textTransform: 'uppercase' },
  tip: { fontFamily: fonts.titleMedium, fontSize: 14.5, lineHeight: 20, color: colors.text, marginTop: 8, letterSpacing: -0.1 },
  hint: { fontFamily: fonts.body, fontSize: 11.5, color: colors.muted, marginTop: 6 },
  dog: { width: 112, height: 112, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6 },
  shadowBlob: {
    position: 'absolute',
    bottom: 5,
    width: 60,
    height: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(120,60,20,0.09)',
  },
});
