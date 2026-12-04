import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

/** The pups a user can pick in Settings. */
export const BREEDS = {
  shiba: { name: 'Shiba', bg: '#FFE4CF', coat: '#F08A3C', ear: '#D96F22', inner: '#FFC7A6', muzzle: '#FFF5EA', ears: 'up', brows: true },
  golden: { name: 'Golden', bg: '#FFEFD2', coat: '#E8B064', ear: '#CE8F3F', inner: '#F4C98E', muzzle: '#FFF2DE', ears: 'flop', brows: false },
  choco: { name: 'Choco', bg: '#F1E4D8', coat: '#8C5B3B', ear: '#6A4027', inner: '#A9744F', muzzle: '#DDB491', ears: 'flop', brows: false },
  husky: { name: 'Husky', bg: '#E2E9F1', coat: '#76808C', ear: '#5E6773', inner: '#F3C1C5', muzzle: '#FFFFFF', ears: 'up', brows: true },
  pug: { name: 'Pug', bg: '#F5ECDF', coat: '#E6CBA3', ear: '#3D3430', inner: '#3D3430', muzzle: '#4A3F3A', ears: 'flop', brows: false },
} as const;
export type Breed = keyof typeof BREEDS;
export const BREED_KEYS = Object.keys(BREEDS) as Breed[];

const INK = '#2A1F1A';

/**
 * A round cartoon dog face (original artwork, drawn with SVG so it stays crisp at any size).
 */
export function DogAvatar({
  breed = 'shiba',
  size = 44,
  ring = false,
  style,
}: {
  breed?: Breed;
  size?: number;
  ring?: boolean; // white outline, for use on coloured backgrounds
  style?: StyleProp<ViewStyle>;
}) {
  const b = BREEDS[breed] ?? BREEDS.shiba;
  return (
    <View
      style={[
        { width: size, height: size, borderRadius: size / 2, overflow: 'hidden' },
        ring && { borderWidth: Math.max(2, size / 22), borderColor: '#fff' },
        style,
      ]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={50} fill={b.bg} />

        <DogFace breed={breed} />
      </Svg>
    </View>
  );
}

/** The eyes on their own, so an animated dog can blink them separately (viewBox 0..100). */
export function DogEyes() {
  return (
    <G>
      <Circle cx={39} cy={58} r={4.2} fill={INK} />
      <Circle cx={61} cy={58} r={4.2} fill={INK} />
      <Circle cx={40.4} cy={56.6} r={1.4} fill="#fff" />
      <Circle cx={62.4} cy={56.6} r={1.4} fill="#fff" />
    </G>
  );
}

/** Ears, head and face in the 0..100 viewBox, without the round background. */
export function DogFace({ breed = 'shiba', eyes = true }: { breed?: Breed; eyes?: boolean }) {
  const b = BREEDS[breed] ?? BREEDS.shiba;
  const darkMuzzle = breed === 'pug';
  return (
    <G>
    {/* Ears behind the head */}
    {b.ears === 'up' ? (
      <G>
        <Path d="M22 50 L26 17 Q28 11 33 15 L49 33 Z" fill={b.ear} />
        <Path d="M78 50 L74 17 Q72 11 67 15 L51 33 Z" fill={b.ear} />
        <Path d="M28 40 L30 23 L41 34 Z" fill={b.inner} />
        <Path d="M72 40 L70 23 L59 34 Z" fill={b.inner} />
      </G>
    ) : null}

    {/* Head */}
    <Ellipse cx={50} cy={57} rx={31} ry={29} fill={b.coat} />

    {b.ears === 'flop' ? (
      <G>
        <Ellipse cx={22} cy={52} rx={10} ry={19} fill={b.ear} transform="rotate(18 22 52)" />
        <Ellipse cx={78} cy={52} rx={10} ry={19} fill={b.ear} transform="rotate(-18 78 52)" />
      </G>
    ) : null}

    {/* Husky / shiba face mask */}
    {b.brows ? <Path d="M50 44 Q38 52 34 68 Q42 84 50 84 Q58 84 66 68 Q62 52 50 44 Z" fill={b.muzzle} opacity={breed === 'husky' ? 1 : 0.95} /> : null}

    {/* Eyebrow dots */}
    {b.brows ? (
      <G>
        <Ellipse cx={39} cy={47} rx={3.6} ry={2.4} fill={b.muzzle} />
        <Ellipse cx={61} cy={47} rx={3.6} ry={2.4} fill={b.muzzle} />
      </G>
    ) : null}

    {/* Muzzle */}
    <Ellipse cx={50} cy={69} rx={16} ry={12} fill={b.muzzle} />

    {/* Eyes */}
    {eyes ? <DogEyes /> : null}

    {/* Blush */}
    <Ellipse cx={30} cy={67} rx={4.5} ry={2.6} fill="#FF8A80" opacity={0.45} />
    <Ellipse cx={70} cy={67} rx={4.5} ry={2.6} fill="#FF8A80" opacity={0.45} />

    {/* Nose, mouth and a little tongue */}
    <Ellipse cx={50} cy={64.5} rx={5.6} ry={4} fill={darkMuzzle ? '#1A1411' : INK} />
    <Ellipse cx={48.4} cy={63.4} rx={1.6} ry={0.9} fill="#fff" opacity={0.5} />
    <Path d="M50 68.5 Q50 73.5 45 73.5" stroke={darkMuzzle ? '#E9D9C6' : INK} strokeWidth={1.8} strokeLinecap="round" fill="none" />
    <Path d="M50 68.5 Q50 73.5 55 73.5" stroke={darkMuzzle ? '#E9D9C6' : INK} strokeWidth={1.8} strokeLinecap="round" fill="none" />
    <Path d="M47.2 74.6 Q50 80.5 52.8 74.6 Z" fill="#FF7B8A" />
    </G>
  );
}
