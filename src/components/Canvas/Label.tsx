import { SkFont, Text } from '@shopify/react-native-skia';
import { FC } from 'react';

interface Props {
  x: number;
  y: number;
  text: string;
  font: SkFont;
  scale: number;
}

export const Label: FC<Props> = ({ x, y, text, font, scale = 1 }) => {
  if (scale < 0.8) {
    return null;
  }
  const fontSize = font.getSize() * scale;
  if (fontSize < 8) {
    return;
  }

  if (font.getSize() < 4) {
    font.setSize(font.getSize() * 1.1);
  }

  return <Text x={x} y={y} text={text} font={font} />;
};
