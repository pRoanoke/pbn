import {
  Pressable,
  Avatar,
  AvatarFallbackText,
  Text,
  FlatList,
  AvatarBadge,
  Progress,
  ProgressFilledTrack,
  LinearGradient,
  View,
} from '@gluestack-ui/themed';
import { Canvas } from '@shopify/react-native-skia';
import { LinearGradient as RNLinearGradient } from 'expo-linear-gradient';
import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Easing, LayoutAnimation, Platform, UIManager } from 'react-native';
import Animated, {
  BounceOut,
  FadeIn,
  FadeOut,
  Layout,
  LinearTransition,
  SlideInRight,
  SlideOutRight,
  SlideOutUp,
  useAnimatedStyle,
} from 'react-native-reanimated';

import { LiquidGauge } from './LiquidGauge';
import { darkenHexColor, isColorTooBright, lighterHexColor } from '../helpers/colors';
import { PathFacet } from '../types/Facet';
import { PaletteInfo } from '../types/Palette';
import { SelectedColorInfo } from '../types/SelectedColorInfo';
import { Maybe } from '../types/Utils';

interface Props {
  colorPalette?: PaletteInfo[];
  onColorSelect: (color: string, index: number) => void;
  selectedColor: Maybe<SelectedColorInfo>;
  facetPaths: PathFacet[];
}

export const Palette: FC<Props> = ({
  colorPalette = [],
  onColorSelect,
  selectedColor,
  facetPaths,
}) => {
  const facetCountPerColor = useMemo(() => {
    return facetPaths.reduce(
      (acc, curr) => ({ ...acc, [curr.color]: (acc[curr.color] ?? 0) + 1 }),
      {}
    );
  }, [facetPaths]);

  const unclearedFacetsPerColor = useMemo(() => {
    return facetPaths
      .filter(({ isFilled }) => !isFilled)
      .reduce((acc, curr) => ({ ...acc, [curr.color]: (acc[curr.color] ?? 0) + 1 }), {});
  }, [facetPaths]);

  const getCellPercentage = useCallback(
    (color) => (unclearedFacetsPerColor[color] / facetCountPerColor[color]) * 100,
    [unclearedFacetsPerColor, facetCountPerColor]
  );

  if (!colorPalette.length) {
    return;
  }

  return (
    <FlatList
      p="$2"
      $base-width={Platform.OS !== 'web' ? '$full' : 300}
      $sm-width={Platform.OS !== 'web' ? '$full' : 350}
      $lg-width={Platform.OS !== 'web' ? '$full' : 500}
      $xs-width={Platform.OS !== 'web' ? '$full' : 300}
      horizontal
      data={colorPalette}
      renderItem={({ item }: { item: PaletteInfo; index: number }) => {
        if (!item.color) return;
        const { id, color } = item;
        return (
          <Pressable mx="$1" key={color} onPress={() => onColorSelect(color, id)}>
            <Animated.View entering={FadeIn} exiting={FadeOut}>
              {Platform.OS === 'web' ? (
                <Avatar
                  size="md"
                  borderRadius="$xl"
                  borderColor={darkenHexColor(color, selectedColor?.id === id ? 40 : 5)}
                  borderWidth="$1"
                >
                  <LinearGradient
                    height="100%"
                    borderRadius="$xl"
                    width="100%"
                    alignItems="center"
                    justifyContent="center"
                    locations={[
                      getCellPercentage(color) ? 1 - getCellPercentage(color) / 100 : 1,
                      getCellPercentage(color) ? 1 - getCellPercentage(color) / 100 : 1,
                    ]}
                    colors={[color, darkenHexColor(color, 40)]}
                    as={RNLinearGradient}
                  >
                    <Text color={isColorTooBright(color)} size="lg">
                      {id}
                    </Text>
                  </LinearGradient>
                </Avatar>
              ) : (
                <LiquidGauge
                  key={color}
                  config={{
                    circleColor:
                      selectedColor?.color === color
                        ? darkenHexColor(color, 1)
                        : darkenHexColor(color, 25),
                    circleThickness: selectedColor?.color === color ? 0.25 : 0.05,
                    textColor: getCellPercentage(color) < 65 ? 'black' : isColorTooBright(color),
                    waveTextColor: isColorTooBright(color),
                    waveColor: color,
                    waveAnimateTime: 1000,
                  }}
                  width={50}
                  height={50}
                  text={String(id)}
                  value={getCellPercentage(color)}
                />
              )}
            </Animated.View>
          </Pressable>
        );
      }}
      showsHorizontalScrollIndicator={false}
    />
  );
};
