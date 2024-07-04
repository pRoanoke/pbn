import 'reflect-metadata';
import 'react-native-gesture-handler';
import { config } from '@gluestack-ui/config';
import {GluestackUIProvider, Text, Button, ButtonText, View, Spinner, set} from '@gluestack-ui/themed';
import { rect, Skia, SkImage, useFont } from '@shopify/react-native-skia';
import axios from 'axios';
import Constants from 'expo-constants';
import * as ImagePicker from 'expo-image-picker';
import { ImagePickerAsset } from 'expo-image-picker';
import { useMemo, useState } from 'react';
import {LayoutAnimation, Platform, UIManager, useWindowDimensions} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { time, timeEnd } from './core/ProcessManager';
import { processImage as process } from './core/main';
import { Canvas } from './components/Canvas';
import { Palette } from './components/Palette';
import type { PathFacet } from './types/Facet';
import { Label } from './types/Label';
import { PaletteInfo } from './types/Palette';
import { ProcessResult } from './types/ProcessResult';
import { parseSettings, rgbToHex } from './utils';
import {SettingsModal} from "./components/SettingsModal";

// todo: types


export type Pixel = {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
  a: number;
};

export default function ImageProcess() {
  // State variables and useEffect for handling image changes
  const [selectedColor, setSelectedColor] = useState(null);
  const [sizeMultiplier, setSizeMultiplier] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const { width: stageWidth, height: stageHeight } = useWindowDimensions();
  const [palette, setPalette] = useState<PaletteInfo[]>([]);
  const [facetPaths, setFacetPaths] = useState<PathFacet[]>([]);
  const [labels, setLabels] = useState<Label[]>([]);
  const [settings, setSettings] = useState(parseSettings)
  const [canvasDimensions, setCanvasDimensions] = useState<{ width?: number; height?: number }>({});

  const font = useFont(Platform.OS === 'web' ? 'http://localhost:19006/assets/fonts/Roboto-Light.ttf' : require('../assets/fonts/Roboto-Regular.ttf'));


  const layoutAnimConfig = {
    duration: 300,
    update: {
      type: LayoutAnimation.Types.easeInEaseOut,
    },
    delete: {
      duration: 500,
      type: LayoutAnimation.Types.easeInEaseOut,
      property: LayoutAnimation.Properties.opacity,
    },
  };

  if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }

  const onColorSelect = (color, id) => {
    setSelectedColor({ id, color });
  };

  const processImage = async (image: ImagePickerAsset) => {
    const data = Skia.Data.fromBase64(image.base64);
    const skiaImage = Skia.Image.MakeImageFromEncoded(data);
    time('full process');

    let resizeWidth = skiaImage.width();
    let resizeHeight = skiaImage.height();
    if (
      settings.resizeImageIfTooLarge &&
      (skiaImage.width() > settings.resizeImageWidth ||
        skiaImage.height() > settings.resizeImageHeight)
    ) {
      // Resize width
      if (resizeWidth > settings.resizeImageWidth) {
        const newWidth = settings.resizeImageWidth;
        const newHeight = (skiaImage.height() / skiaImage.width()) * newWidth;
        resizeWidth = newWidth;
        resizeHeight = newHeight;
      }

      // Resize height
      if (resizeHeight > settings.resizeImageHeight) {
        const newHeight = settings.resizeImageHeight;
        resizeWidth = (resizeWidth / resizeHeight) * newHeight;
        resizeHeight = newHeight;
      }
    }
    resizeWidth = Math.round(resizeWidth);
    resizeHeight = Math.round(resizeHeight);
    const canvas = Skia.Surface.Make(resizeWidth, resizeHeight)!.getCanvas();
    canvas.drawImageRect(
      skiaImage,
      rect(0, 0, skiaImage.width(), skiaImage.height()),
      rect(0, 0, resizeWidth, resizeHeight),
      Skia.Paint()
    );
    const pixels = canvas.readPixels(0, 0, {
      alphaType: skiaImage.getImageInfo().alphaType,
      colorType: skiaImage.getImageInfo().colorType,
      width: resizeWidth,
      height: resizeHeight,
    });
    const processingResult = await process(
      {
        data: pixels,
        width: resizeWidth,
        height: resizeHeight,
      },
      settings
    );
    processResult(processingResult as ProcessResult);
    timeEnd('full process');
    // try {
    //   const { data } = await axios.post(
    //     `https://ff408mv9t0.execute-api.eu-central-1.amazonaws.com/dev/process-image
    // `,
    //     {
    //       settings,
    //       imageData: image.base64,
    //     }
    //   );
    //   processResult(data?.data);
    // } catch (error) {
    //   if (error.response) {
    //     // The request was made and the server responded with a status code
    //     // that falls out of the range of 2xx
    //     console.log(error.response.data);
    //     console.log(error.response.status);
    //     console.log(error.response.headers);
    //   } else if (error.request) {
    //     // The request was made but no response was received
    //     // `error.request` is an instance of XMLHttpRequest in the browser and an instance of
    //     // http.ClientRequest in node.js
    //     console.log(error.request);
    //   } else {
    //     // Something happened in setting up the request that triggered an Error
    //     console.log('Error', error.message);
    //   }
    //   console.log(error.config);
    //   throw error;
    // }
  };

  const processResult = (processingResult: ProcessResult) => {
    const { facetResult, colorsByIndex } = processingResult;
    // Setting palette according to given result
    const sizeMultiplierToFitImage = Math.min(stageWidth / facetResult.width, stageHeight / facetResult.height);
    setSizeMultiplier(sizeMultiplierToFitImage);
    setCanvasDimensions({ width: facetResult.width * sizeMultiplierToFitImage, height: facetResult.height * sizeMultiplierToFitImage });

    const pathsArray: PathFacet[] = [];
    for (const f of facetResult.facets.filter(Boolean)) {
      if (f != null && f.borderSegments.length > 0) {
        const skiaPath = Skia.Path.Make();
        const path = f.fullPath || f.getFullPathFromBorderSegments(true);

        if (path[0].x !== path[path.length - 1].x || path[0].y !== path[path.length - 1].y) {
          path.push(path[0]);
        }

        skiaPath.moveTo(path[0].x * sizeMultiplierToFitImage, path[0].y * sizeMultiplierToFitImage);

        for (let i = 1; i < path.length; i++) {
          const midpointX = (path[i].x + path[i - 1].x) / 2;
          const midpointY = (path[i].y + path[i - 1].y) / 2;
          skiaPath.quadTo(
            midpointX * sizeMultiplierToFitImage,
            midpointY * sizeMultiplierToFitImage,
            path[i].x * sizeMultiplierToFitImage,
            path[i].y * sizeMultiplierToFitImage
          );
        }
        skiaPath.close();

        pathsArray.push({
          path: skiaPath,
          color: rgbToHex(
            colorsByIndex[f.color][0],
            colorsByIndex[f.color][1],
            colorsByIndex[f.color][2]
          ),
          facet: f,
        });
      }
    }
    const palette = colorsByIndex
      .filter((colorRgb) => pathsArray.find((path) => path.color === rgbToHex(...colorRgb)))
      .map((item, index) => ({ color: rgbToHex(...item), id: index + 1 }));
    setPalette(palette);
    setSelectedColor(palette[0])
    setLabels(pathsArray.map((path) => generateLabel(path, palette, sizeMultiplierToFitImage)));
    setFacetPaths(pathsArray);
  };

  const generateLabel = ({ facet: f, color }: PathFacet, palette, sizeMultiplier) => {
    const labelFontSize = Math.min(
      20,
      (f.labelBounds.width - 10) * sizeMultiplier,
      (f.labelBounds.height - 10) * sizeMultiplier
    );
    const fontTypeFace = Platform.OS === 'web' ? undefined : font.getTypeface();
    const newFont = Skia.Font(
      fontTypeFace,
      labelFontSize
    );
    const text = String(palette.findIndex(({ color: c }) => c === color) + 1);
    const textWidth = Platform.OS === 'web' ? 2 : newFont.measureText(text).width;
    const labelX = (f.labelBounds.minX + f.labelBounds.width / 2) * sizeMultiplier - textWidth / 2;
    const labelY =
      (f.labelBounds.minY + f.labelBounds.height / 2) * sizeMultiplier + labelFontSize / 4;

    return { x: labelX, y: labelY, text, font: newFont };
  };

  const onPressLoadImage = async () => {
    setFacetPaths([]);
    setSizeMultiplier(1);
    setPalette([]);
    setLabels([]);
    const { assets } = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      selectionLimit: 1,
      base64: true,
      quality: 1,
    });
    const data = assets[0];
    setIsLoading(true);
    await processImage(data);
    setIsLoading(false);
  };

  const handleFillFacet = (filledFacet: PathFacet, fillCords): void => {
    const facetIndex = facetPaths.findIndex(({ facet: f }) => f.id === filledFacet.facet.id);
    setFacetPaths((facets) => {
      facets[facetIndex].isFilled = true;
      facets[facetIndex].fillCords = fillCords;
      return [...facets];
    });

    const isColorCompleted = facetPaths
      .filter(({ color }) => color === filledFacet.color)
      .every(({ isFilled }) => isFilled);
    if (isColorCompleted) {
      setSelectedColor(palette[palette.findIndex(({ color }) => color === filledFacet.color) + 1] || palette[palette.findIndex(({ color }) => color === filledFacet.color) - 1]);
      setPalette((palette) => {
        return [...palette.filter(({ color }) => color !== filledFacet.color)];
      });
      LayoutAnimation.configureNext(layoutAnimConfig)
    }
  };

  return (
    <GestureHandlerRootView>
      <GluestackUIProvider config={config}>
        <View mt="$10">
          {isLoading && (
            <View position="absolute" mt="$20" sx={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <Text>Your image's being ready</Text>
              <Spinner mt="$4" size="large" />
            </View>
          )}
          <Canvas
            facets={facetPaths}
            labels={labels}
            canvasDimensions={canvasDimensions}
            selectedColor={selectedColor}
            sizeMultiplier={sizeMultiplier}
            onFillFacet={handleFillFacet}
          />
          <Palette
            facetPaths={facetPaths}
            onColorSelect={onColorSelect}
            colorPalette={palette}
            selectedColor={selectedColor}
          />
        </View>
        <SettingsModal settings={settings} setSettings={setSettings} onCompleteSettings={onPressLoadImage} />
      </GluestackUIProvider>
    </GestureHandlerRootView>
  );
}
