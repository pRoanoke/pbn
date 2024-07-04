import { ClusteringColorSpace, Settings } from './settings';

export type RGB = number[];

export interface IMap<T> {
  [key: string]: T;
}

export async function delay(ms: number) {
  return new Promise((exec) => setTimeout(exec, ms));
}

export class CancellationToken {
  public isCancelled: boolean = false;
}

export interface ImgData {
  width: number;
  height: number;
  data: Uint8Array | Float32Array;
}

export function parseSettings() {
  const settings = new Settings();

  // COLOR SPACE SELECT
  settings.kMeansClusteringColorSpace = ClusteringColorSpace.RGB;
  // Facet removal order
  settings.removeFacetsFromLargeToSmall = true;
  // random seed
  settings.randomSeed = 0;
  // number of colors
  settings.kMeansNrOfClusters = 35;
  // The threshold delta distance of the k-means clustering to reach before stopping. Having a bigger value will speed up the clustering but may yield suboptimal clusters.
  settings.kMeansMinDeltaDifference = 1;
  // Removes any facets that are smaller than the given amount of pixels. Lowering the value will create more detailed results but might be much harder to actually paint due to their size.
  settings.removeFacetsSmallerThanNrOfPoints = 150;
  // If there are more facets than the given maximum number, keep removing the smallest facets until the limit is reached
  settings.maximumNumberOfFacets = 110000;
  // Reducing the amount of points in a border segment (using haar wavelet reduction) will smooth out the quadratic curve more but at a loss of detail.
  // A segment (shared border with a facet) will always retain its start and end point.
  settings.nrOfTimesToHalveBorderSegments = 2;
  // Narrow pixel cleanup removes strips of single pixel rows, which would make some facets have some borders segments that are way too narrow to be useful.
  // The small facet removal can introduce new narrow pixel strips, so this is repeated in a few iterative runs.
  settings.narrowPixelStripCleanupRuns = 3;
  // resize image if too large
  settings.resizeImageIfTooLarge = true;
  settings.resizeImageWidth = 1024;
  settings.resizeImageHeight = 1024;

  // Process color restrictions
  // Specify which colors should be used, one per line in 'r,g,b' format.
  // Use // as comment. If no colors are specified no restrictions are applied. Useful if you only have a few colors of paint on hand.
  // TODO: add colors restricted + less strict
  const colorsConstraint = ['//255,255,255', '//0,0,0'];
  const restrictedColorLines = [...colorsConstraint];
  for (const line of restrictedColorLines) {
    const tLine = line.trim();
    if (tLine.indexOf('//') !== 0) {
      const rgbParts = tLine.split(',');
      if (rgbParts.length === 3) {
        const [red, green, blue] = rgbParts.map((part) => {
          let value = parseInt(part);
          value = isNaN(value) ? 0 : Math.min(255, Math.max(0, value));
          return value;
        });
        settings.kMeansColorRestrictions.push([red, green, blue]);
      }
    }
  }

  return settings;
}
