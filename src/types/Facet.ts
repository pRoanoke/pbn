import type { SkPath } from '@shopify/react-native-skia';

import { Maybe } from './Utils';
import { Facet } from '../../backend/src/core/FacetManager';

export interface PathFacet {
  facet: Facet;
  path: SkPath;
  color: string;
  isFilled?: Maybe<boolean>;
  fillCords?: { x: number; y: number };
}
