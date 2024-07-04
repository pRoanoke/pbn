import { FacetResult, Facet } from './FacetManager';
import { delay, IMap } from './common';
import {fill, scanline} from './lib/fill';
import { BoundingBox } from './structs/BoundingBox';
import { Point } from './structs/Point';
import { BooleanArray2D, Uint32Array2D, Uint8Array2D } from './structs/TypedArrays';

export class FacetCreator {
  /**
   *  Constructs the facets with its border points for each area of pixels of the same color
   */
  public static async getFacets(
    width: number,
    height: number,
    imgColorIndices: Uint8Array2D,
    onUpdate: ((progress: number) => void) | null = null
  ): Promise<FacetResult> {
    const result = new FacetResult();
    result.width = width;
    result.height = height;
    const visited = new BooleanArray2D(result.width, result.height);
    result.facetMap = new Uint32Array2D(result.width, result.height);
    result.facets = [];

    let count = 0;
    for (let j = 0; j < result.height; j++) {
      for (let i = 0; i < result.width; i++) {
        if (!visited.get(i, j)) {
          const colorIndex = imgColorIndices.get(i, j);
          const facetIndex = result.facets.length;
          const facet = FacetCreator.buildFacet(
            facetIndex,
            colorIndex,
            i,
            j,
            visited,
            imgColorIndices,
            result
          );
          result.facets.push(facet);
          // Update less frequently to reduce overhead
          if (count % 1000 === 0 && onUpdate != null) {
            await delay(0);
            onUpdate(count / (result.width * result.height));
          }
        }
        count++;
      }
    }

    // Consider optimizing or conditionally executing this step
    for (const f of result.facets) {
      if (f != null) {
        FacetCreator.buildFacetNeighbour(f, result);
      }
    }

    if (onUpdate != null) {
      onUpdate(1);
    }
    return result;
  }

  /**
   *  Builds a facet at given x,y using depth first search to visit all pixels of the same color
   */
  public static buildFacet(
    facetIndex: number,
    facetColorIndex: number,
    x: number,
    y: number,
    visited: BooleanArray2D,
    imgColorIndices: Uint8Array2D,
    facetResult: FacetResult
  ) {
    const facet = new Facet();
    facet.id = facetIndex;
    facet.color = facetColorIndex;
    facet.bbox = new BoundingBox();
    facet.borderPoints = [];

    facet.neighbourFacetsIsDirty = true; // not built neighbours yet
    facet.neighbourFacets = null;

    scanline(
      x,
      y,
      facetResult.width,
      facetResult.height,
      (ptx, pty) => visited.get(ptx, pty) || imgColorIndices.get(ptx, pty) !== facetColorIndex,
      (ptx, pty) => {
        visited.set(ptx, pty, true);
        facetResult.facetMap.set(ptx, pty, facetIndex);
        facet.pointCount++;
        const isInnerPoint = imgColorIndices.matchAllAround(ptx, pty, facetColorIndex);
        if (!isInnerPoint) {
          facet.borderPoints.push(new Point(ptx, pty));
        }
        // update bounding box of facet
        if (ptx > facet.bbox.maxX) {
          facet.bbox.maxX = ptx;
        }
        if (pty > facet.bbox.maxY) {
          facet.bbox.maxY = pty;
        }
        if (ptx < facet.bbox.minX) {
          facet.bbox.minX = ptx;
        }
        if (pty < facet.bbox.minY) {
          facet.bbox.minY = pty;
        }
      }
    );
    return facet;
  }

  /**
   * Check which neighbour facets the given facet has by checking the neighbour facets at each border point
   */
  public static buildFacetNeighbour(facet: Facet, facetResult: FacetResult) {
    facet.neighbourFacets = [];
    const uniqueFacets: IMap<boolean> = {}; // poor man's set
    for (const pt of facet.borderPoints) {
      if (pt.x - 1 >= 0) {
        const leftFacetId = facetResult.facetMap.get(pt.x - 1, pt.y);
        if (leftFacetId !== facet.id) {
          uniqueFacets[leftFacetId] = true;
        }
      }
      if (pt.y - 1 >= 0) {
        const topFacetId = facetResult.facetMap.get(pt.x, pt.y - 1);
        if (topFacetId !== facet.id) {
          uniqueFacets[topFacetId] = true;
        }
      }
      if (pt.x + 1 < facetResult.width) {
        const rightFacetId = facetResult.facetMap.get(pt.x + 1, pt.y);
        if (rightFacetId !== facet.id) {
          uniqueFacets[rightFacetId] = true;
        }
      }
      if (pt.y + 1 < facetResult.height) {
        const bottomFacetId = facetResult.facetMap.get(pt.x, pt.y + 1);
        if (bottomFacetId !== facet.id) {
          uniqueFacets[bottomFacetId] = true;
        }
      }
    }
    for (const k of Object.keys(uniqueFacets)) {
      if (uniqueFacets.hasOwnProperty(k)) {
        facet.neighbourFacets.push(parseInt(k));
      }
    }
    // the neighbour array is updated so it's not dirty anymore
    facet.neighbourFacetsIsDirty = false;
  }
}
