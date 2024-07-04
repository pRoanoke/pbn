import { Facet, FacetResult } from '../../pbnify-backend/core/FacetManager';
import { RGB } from '../../pbnify-backend/core/common';
import { Uint32Array2D } from '../../pbnify-backend/core/structs/TypedArrays';

export class FacetResult {
  public facetMap!: Uint32Array2D;
  public facets!: (Facet | null)[];

  public width!: number;
  public height!: number;
}

export class ProcessResult {
  public facetResult!: FacetResult;
  public colorsByIndex!: RGB[];
}
