import {
  ImageShader,
  Paint,
  Path,
  Circle,
  Group,
  SkPath,
  SkImage,
  Skia,
  usePathValue,
} from '@shopify/react-native-skia';
import React, { FC, useEffect, useMemo } from 'react';
import { useSharedValue, withTiming } from 'react-native-reanimated';

import { darkenHexColor } from '../../helpers/colors';
import { Maybe } from '../../types/Utils';

function calculateDistance(x1, y1, x2, y2) {
  return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
}

const generateChessboardPattern = () => {
  const boardSize = 20;
  const tileSize = 5;
  const surface = Skia.Surface.Make(20, 20);
  const canvas = surface.getCanvas();
  const paint = Skia.Paint();
  paint.setAntiAlias(true);

  for (let y = 0; y < boardSize; y++) {
    for (let x = 0; x < boardSize; x++) {
      paint.setColor((x + y) % 2 === 0 ? Skia.Color('#b2b2b2') : Skia.Color('#f5f5f5'));
      canvas.drawRect(Skia.XYWHRect(x * tileSize, y * tileSize, tileSize, tileSize), paint);
    }
  }

  return surface.makeImageSnapshot();
};

// Calculate the maximum radius given a bounding box (x, y, width, height) and a start point
function calculateMaxRadius(boundingBox, startPoint) {
  // Calculate each corner based on boundingBox
  const corners = [
    { x: boundingBox.x, y: boundingBox.y }, // Top-left
    { x: boundingBox.x + boundingBox.width, y: boundingBox.y }, // Top-right
    { x: boundingBox.x, y: boundingBox.y + boundingBox.height }, // Bottom-left
    { x: boundingBox.x + boundingBox.width, y: boundingBox.y + boundingBox.height }, // Bottom-right
  ];

  // Calculate distances from startPoint to each corner
  const distances = corners.map((corner) =>
    calculateDistance(startPoint.x, startPoint.y, corner.x, corner.y)
  );

  // Determine the maximum radius needed
  return Math.max(...distances);
}

interface Props {
  path: SkPath;
  color: string;
  selectedColor: Maybe<string>;
  isFilled: boolean;
  shaderImage: SkImage;
  fillCords: Maybe<{ x: number; y: number }>;
  overflowValue: number;
}

export const FacetPath: FC<Props> = ({
  path,
  color,
  selectedColor,
  isFilled,
  overflowValue,
  fillCords = {
    x: path?.getBounds().x + path?.getBounds().width / 2,
    y: path?.getBounds().y + path?.getBounds().height / 2,
  },
}) => {
  const radius = useSharedValue(0);
  const maxRadius = useMemo(
    () =>
      calculateMaxRadius(path.getBounds(), {
        x: fillCords.x,
        y: fillCords.y,
      }),
    [path, fillCords]
  );
  const chessboardImage = useMemo(() => generateChessboardPattern(), []);

  useEffect(() => {
    if (isFilled) {
      console.log(fillCords);

      // Assume maxRadius is calculated based on the path bounds to fully cover the path when filled.
      // You would calculate this based on the specific dimensions and needs of your path.
      radius.value = withTiming(maxRadius, { duration: 500 });
    }
  }, [isFilled]);
  return (
    <>
      <Path path={path}>
        {/*here alpha mask*/}
        <Paint
          color={darkenHexColor(color, 1)}
          style="stroke"
          strokeWidth={1}
          opacity={isFilled ? 0 : 1}
        />
        {/*{!isFilled && selectedColor !== color && <Paint color="white" opacity={1} />}*/}
        {/*<Paint color={color} style="stroke" strokeWidth={1} opacity={isFilled ? 1 : 0} />*/}
        {/*<Paint color={color} opacity={isFilled ? 1 : 0} />*/}
        {selectedColor === color && (
          <ImageShader
            image={chessboardImage}
            ty="repeat"
            tx="repeat"
            rect={path.computeTightBounds()}
          />
        )}
      </Path>
      <Group clip={path}>
        {/* Animated circle that simulates the spreading fill */}
        <Circle cx={fillCords.x} cy={fillCords.y} r={1000} color={color} />
      </Group>
    </>
  );
};
