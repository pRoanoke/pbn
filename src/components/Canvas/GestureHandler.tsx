import type { SkRect } from '@shopify/react-native-skia';
import {
  Matrix4,
  multiply4,
  rotateZ,
  scale,
  translate,
  convertToColumnMajor,
  convertToAffineMatrix,
} from '@shopify/react-native-skia';
import React from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureStateChangeEvent,
  TapGestureHandlerEventPayload,
} from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

interface GestureHandlerProps {
  matrix: SharedValue<Matrix4>;
  matrixView: SharedValue<Matrix4>;
  dimensions: SkRect;
  isDebugMode: boolean;
  overflowValue?: number;
  handleTap: (e: GestureStateChangeEvent<TapGestureHandlerEventPayload>, offset: Matrix4) => void;
  label: string;
  maximumScale?: number;
}

export const GestureHandler = ({
  matrix,
  dimensions,
  isDebugMode,
  overflowValue,
  matrixView,
  label,
  handleTap,
  maximumScale = 6,
}: GestureHandlerProps) => {
  const { x, y, width, height } = dimensions;
  const offsetWidth = width + overflowValue * 2;
  const offsetHeight = height + overflowValue * 2;
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const origin = useSharedValue({ x: 0, y: 0 });
  const offset = useSharedValue(Matrix4());

  const tap = Gesture.Tap()
    .runOnJS(true)
    .onStart((e) => {
      handleTap(e, offset.value);
    });

  const pan = Gesture.Pan()
    .onBegin((e) => {
      offset.value = matrix.value;
    })
    .onChange((e) => {
      matrix.value = multiply4(translate(e.changeX, e.changeY), matrix.value);
    })
    .onEnd((e) => {
      const currentMatrix = matrix.value;
      const translateX = currentMatrix[3];
      const translateY = currentMatrix[7];
      const currentScale = currentMatrix[0];

      let correctedX = translateX;
      let correctedY = translateY;

      // Calculate bounds considering scale and overflow
      const canvasScaledWidth = dimensions.width * currentScale;
      const canvasScaledHeight = dimensions.height * currentScale;

      const minX = screenWidth / 2 - canvasScaledWidth + overflowValue / 2;
      const minY = screenHeight / 2 - canvasScaledHeight + overflowValue / 2;

      // Correcting X position
      if (translateX > overflowValue / 2) {
        correctedX = overflowValue / 2;
        // negative translate move
      } else if (translateX + dimensions.width * currentScale < overflowValue / 2) {
        // you need to fix line below to put left edge at the center of the screen CONSIDERING CURRENT SCALE!
        correctedX = minX - overflowValue / 2;
      }

      if (translateY > overflowValue / 2) {
        correctedY = overflowValue / 2;
        // negative translate move
      } else if (translateY + dimensions.height * currentScale < overflowValue) {
        // you need to fix line below to put left edge at the center of the screen CONSIDERING CURRENT SCALE!
        correctedY = minY - overflowValue / 2;
      }

      // Apply the correction
      matrix.value = multiply4(
        translate(correctedX - translateX, correctedY - translateY),
        currentMatrix
      );
    });

  const pinch = Gesture.Pinch()
    .onBegin((e) => {
      origin.value = {
        x: e.focalX - overflowValue,
        y: e.focalY - overflowValue,
      };
      offset.value = matrix.value;
    })
    .onChange((e) => {
      matrix.value = multiply4(offset.value, scale(e.scale, e.scale, 1, origin.value));
    })
    .onEnd((e) => {
      const deltaCoefficient = 1.7;
      if (offsetWidth * matrix.value[0] < screenWidth * deltaCoefficient) {
        offset.value = matrix.value;
        // Current pixel ratio to screenWidth (minimum zoom possible)
        const pixelLossZoomRatio =
          (screenWidth * deltaCoefficient) / (matrix.value[0] * offsetWidth);
        matrix.value = multiply4(
          offset.value,
          scale(pixelLossZoomRatio, pixelLossZoomRatio, 1, origin.value)
        );
      } else if (matrix.value[0] > maximumScale) {
        matrix.value = multiply4(offset.value, scale(1, 1, 1, origin.value));
      }
    });

  const style = useAnimatedStyle(() => {
    const m4 = convertToColumnMajor(matrixView.value);
    return {
      position: 'absolute',
      left: -overflowValue * matrixView.value[0],
      top: -overflowValue * matrixView.value[0],
      width: offsetWidth,
      zIndex: 9000,
      height: offsetHeight,
      backgroundColor: isDebugMode ? 'rgba(100, 200, 300, 0.4)' : 'transparent',
      transform: [
        { translateX: -offsetWidth / 2 },
        { translateY: -offsetHeight / 2 },
        {
          matrix: Platform.OS === 'web' ? convertToAffineMatrix(m4) : (m4 as unknown as number[]),
        },
        { translateX: offsetWidth / 2 },
        { translateY: offsetHeight / 2 },
      ],
    };
  });
  const gesture = Gesture.Race(pinch, pan, tap);
  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={style} accessible accessibilityLabel={label} />
    </GestureDetector>
  );
};
