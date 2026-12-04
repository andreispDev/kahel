import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

/**
 * The Kahel orange, reversed for orange backgrounds: a white fruit with a deep-orange face.
 * Same artwork as assets/splash-icon.png (viewBox 0..1024), so the native and animated splash line up.
 */
export function KahelLogo({ size = 160, face = '#DD4F0D', leaf = true, body = true }: { size?: number; face?: string; leaf?: boolean; body?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      {leaf && (
        <G>
          <Path d="M510 294 Q504 232 540 200" stroke="#fff" strokeWidth={24} strokeLinecap="round" fill="none" />
          <Path d="M540 240 Q600 160 748 186 Q700 284 540 240 Z" fill="#fff" />
          <Path d="M558 236 Q640 204 722 192" stroke="#FFD2B3" strokeWidth={10} strokeLinecap="round" fill="none" />
        </G>
      )}
      {body && (
        <G>
          <Circle cx={512} cy={575} r={285} fill="#fff" />
          <Ellipse cx={405} cy={438} rx={72} ry={48} fill="#FFE9DA" transform="rotate(-28 405 438)" />
          <Ellipse cx={380} cy={636} rx={40} ry={24} fill="#FFC9A8" />
          <Ellipse cx={644} cy={636} rx={40} ry={24} fill="#FFC9A8" />
          <Path d="M395 588 Q430 548 463 588" stroke={face} strokeWidth={22} strokeLinecap="round" fill="none" />
          <Path d="M560 588 Q595 548 628 588" stroke={face} strokeWidth={22} strokeLinecap="round" fill="none" />
          <Path d="M482 636 Q512 668 541 636" stroke={face} strokeWidth={20} strokeLinecap="round" fill="none" />
        </G>
      )}
    </Svg>
  );
}
