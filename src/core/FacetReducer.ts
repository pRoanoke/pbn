import axios from 'axios';

import { ColorReducer } from './ColorReducer';
import { FacetCreator } from './FacetCreator';
import { Facet, FacetResult } from './FacetManager';
import { time, timeEnd } from './ProcessManager';
import { delay, IMap, RGB } from './common';
import { Point } from './structs/Point';
import { BooleanArray2D, Uint8Array2D } from './structs/TypedArrays';

export class FacetReducer {
  private static visitedCache: BooleanArray2D | null = null;

  public static chunkArray<T>(array: T[], size: number): T[][] {
    const chunkedArr = [];
    for (let i = 0; i < array.length; i += size) {
      chunkedArr.push(array.slice(i, i + size));
    }
    return chunkedArr;
  }

  public static async reduceFacets(
    smallerThan: number,
    removeFacetsFromLargeToSmall: boolean,
    maximumNumberOfFacets: number,
    colorsByIndex: RGB[],
    facetResult: FacetResult,
    imgColorIndices: Uint8Array2D,
    onUpdate: ((progress: number) => void) | null = null
  ) {
    time('FacetReducer.reduceFacets');

    if (
      FacetReducer.visitedCache === null ||
      FacetReducer.visitedCache.width !== facetResult.width ||
      FacetReducer.visitedCache.height !== facetResult.height
    ) {
      FacetReducer.visitedCache = new BooleanArray2D(facetResult.width, facetResult.height);
    } else {
      FacetReducer.visitedCache.arr.fill(0);
    }

    const colorDistances: number[][] = ColorReducer.buildColorDistanceMatrix(colorsByIndex);
    const facetProcessingOrder = FacetReducer.calculateFacetProcessingOrder(
      facetResult,
      removeFacetsFromLargeToSmall
    );

    let curTime = Date.now();
    for (let fidx = 0; fidx < facetProcessingOrder.length; fidx++) {
      const facetId = facetProcessingOrder[fidx];
      const f = facetResult.facets[facetId];

      if (f && f.pointCount < smallerThan) {
        FacetReducer.deleteFacet(facetId, facetResult, imgColorIndices, colorDistances);

        if (Date.now() - curTime > 500) {
          curTime = Date.now();
          await delay(0);
          onUpdate?.((0.5 * fidx) / facetProcessingOrder.length);
        }
      }
    }

    let facetCount = facetResult.facets.filter((f) => f != null).length;
    if (facetCount > maximumNumberOfFacets) {
      console.log(
        `There are still ${facetCount} facets, more than the maximum of ${maximumNumberOfFacets}. Removing the smallest facets`
      );
    }

    const startFacetCount = facetCount;
    while (facetCount > maximumNumberOfFacets) {
      const facetProcessingOrder = facetResult.facets
        .filter((f) => f != null)
        .slice(0)
        .sort((a, b) => a!.pointCount - b!.pointCount)
        .map((f) => f!.id);

      const facetToRemove = facetResult.facets[facetProcessingOrder[0]];

      FacetReducer.deleteFacet(facetToRemove!.id, facetResult, imgColorIndices, colorDistances);
      facetCount = facetResult.facets.filter((f) => f != null).length;

      if (Date.now() - curTime > 500) {
        curTime = Date.now();
        await delay(0);
        onUpdate?.(
          0.5 +
            0.5 *
              (1 - (facetCount - maximumNumberOfFacets) / (startFacetCount - maximumNumberOfFacets))
        );
      }
    }

    onUpdate?.(1);
  }

  private static calculateFacetProcessingOrder(
    facetResult: FacetResult,
    removeFacetsFromLargeToSmall: boolean
  ): number[] {
    const facets = facetResult.facets
      .filter((f) => f != null)
      .slice()
      .sort((a, b) => a!.pointCount - b!.pointCount)
      .map((f) => f!.id);
    return removeFacetsFromLargeToSmall ? facets.reverse() : facets;
  }

  public static deleteFacet(
    facetIdToRemove: number,
    facetResult: FacetResult,
    imgColorIndices: Uint8Array2D,
    colorDistances: number[][]
  ) {
    const facetToRemove = facetResult.facets[facetIdToRemove];
    if (!facetToRemove) return;

    if (facetToRemove.neighbourFacetsIsDirty) {
      FacetCreator.buildFacetNeighbour(facetToRemove, facetResult);
    }

    if (facetToRemove.neighbourFacets && facetToRemove.neighbourFacets.length > 0) {
      for (let j = facetToRemove.bbox.minY; j <= facetToRemove.bbox.maxY; j++) {
        for (let i = facetToRemove.bbox.minX; i <= facetToRemove.bbox.maxX; i++) {
          if (facetResult.facetMap.get(i, j) === facetToRemove.id) {
            const closestNeighbour = FacetReducer.getClosestNeighbourForPixel(
              facetToRemove,
              facetResult,
              i,
              j,
              colorDistances // Correctly passing colorDistances
            );
            if (closestNeighbour !== -1) {
              imgColorIndices.set(i, j, facetResult.facets[closestNeighbour]!.color);
            } else {
              console.warn(`No closest neighbour found for point ${i},${j}`);
            }
          }
        }
      }
    }

    FacetReducer.rebuildForFacetChange(facetToRemove, imgColorIndices, facetResult);

    facetResult.facets[facetToRemove.id] = null;
  }

  private static rebuildForFacetChange(
    facet: Facet,
    imgColorIndices: Uint8Array2D,
    facetResult: FacetResult
  ) {
    const visitedArrayCache = FacetReducer.visitedCache;
    FacetReducer.rebuildChangedNeighbourFacets(
      visitedArrayCache,
      facet,
      imgColorIndices,
      facetResult
    );

    let needsToRebuild = false;
    const width = facetResult.width,
      height = facetResult.height;

    for (let y = facet.bbox.minY; y <= facet.bbox.maxY; y++) {
      for (let x = facet.bbox.minX; x <= facet.bbox.maxX; x++) {
        if (facetResult.facetMap.get(x, y) === facet.id) {
          needsToRebuild = true;
          for (const [dx, dy] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ]) {
            const nx = x + dx,
              ny = y + dy;
            if (
              nx >= 0 &&
              nx < width &&
              ny >= 0 &&
              ny < height &&
              facetResult.facetMap.get(nx, ny) !== facet.id
            ) {
              const neighbourFacetId = facetResult.facetMap.get(nx, ny);
              const neighbourFacet = facetResult.facets[neighbourFacetId];
              if (neighbourFacet) {
                imgColorIndices.set(x, y, neighbourFacet.color);
                break;
              }
            }
          }
        }
      }
    }

    if (needsToRebuild) {
      FacetReducer.rebuildChangedNeighbourFacets(
        visitedArrayCache,
        facet,
        imgColorIndices,
        facetResult
      );
    }
  }

  private static getClosestNeighbourForPixel(
    facet: Facet,
    facetResult: FacetResult,
    x: number,
    y: number,
    colorDistances: number[][]
  ): number {
    let closestNeighbour = -1,
      minDistance = Infinity;
    const facetId = facet.id;

    for (const neighbourFacetId of facet.neighbourFacets) {
      if (neighbourFacetId === facetId) continue;
      const neighbourFacet = facetResult.facets[neighbourFacetId];
      if (neighbourFacet) {
        const distance = colorDistances[facet.color][neighbourFacet.color];
        if (distance < minDistance) {
          minDistance = distance;
          closestNeighbour = neighbourFacetId;
        }
      }
    }
    return closestNeighbour;
  }

  private static rebuildChangedNeighbourFacets(
    visitedArrayCache: BooleanArray2D,
    facetToRemove: Facet,
    imgColorIndices: Uint8Array2D,
    facetResult: FacetResult
  ) {
    const changedNeighboursSet = new Set<number>();

    if (facetToRemove.neighbourFacetsIsDirty) {
      FacetCreator.buildFacetNeighbour(facetToRemove, facetResult);
    }

    for (const neighbourIdx of facetToRemove.neighbourFacets || []) {
      const neighbour = facetResult.facets[neighbourIdx];
      if (!neighbour) continue;

      changedNeighboursSet.add(neighbourIdx);
      if (neighbour.neighbourFacetsIsDirty) {
        FacetCreator.buildFacetNeighbour(neighbour, facetResult);
      }

      neighbour.neighbourFacets?.forEach((n) => changedNeighboursSet.add(n));

      const newFacet = FacetCreator.buildFacet(
        neighbourIdx,
        neighbour.color,
        neighbour.borderPoints[0].x,
        neighbour.borderPoints[0].y,
        visitedArrayCache,
        imgColorIndices,
        facetResult
      );
      facetResult.facets[neighbourIdx] = newFacet?.pointCount > 0 ? newFacet : null;
    }

    // Efficiently reset the visited array cache
    for (const neighbourIdx of changedNeighboursSet) {
      const neighbour = facetResult.facets[neighbourIdx];
      if (neighbour) {
        for (let y = neighbour.bbox.minY; y <= neighbour.bbox.maxY; y++) {
          for (let x = neighbour.bbox.minX; x <= neighbour.bbox.maxX; x++) {
            if (facetResult.facetMap.get(x, y) === neighbour.id) {
              visitedArrayCache.set(x, y, false);
            }
          }
        }
      }
    }

    // Deferred update of neighbour arrays
    changedNeighboursSet.forEach((neighbourIdx) => {
      const f = facetResult.facets[neighbourIdx];
      if (f) {
        f.neighbourFacets = null;
        f.neighbourFacetsIsDirty = true;
      }
    });
  }
}
