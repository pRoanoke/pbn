import { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

export const DustParticle = ({ x, y, color }) => {
  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);
  const display = useSharedValue('flex');

  const animateParticle = () => {
    opacity.value = withTiming(0, { duration: 3000, easing: Easing.ease });
    scale.value = withTiming(100, { duration: 10000, easing: Easing.ease });
    setTimeout(() => display.modify(() => 'none'), 10000);
  };
  useEffect(() => {
    animateParticle();
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
      transform: [{ scale: scale.value }],
      display: display.value,
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'relative',
          width: 1,
          height: 1,
          backgroundColor: color, // Adjust the color as needed
          left: x,
          top: y,
        },
        animatedStyle,
      ]}
    />
  );
};
