import { SkFont } from '@shopify/react-native-skia';

export interface Label {
  x: number;
  y: number;
  font: SkFont;
  text: string;
}
