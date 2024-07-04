/**
 * Module that manages the GUI when processing
 */

import { ColorMapResult, ColorReducer } from './ColorReducer';
import { FacetBorderSegmenter } from './FacetBorderSegmenter';
import { FacetCreator } from './FacetCreator';
import { FacetLabelPlacer } from './FacetLabelPlacer';
import { FacetResult } from './FacetManager';
import { FacetReducer } from './FacetReducer';
import { FacetTracer } from './FacetTracer';
import { CancellationToken, IMap, ImgData, RGB } from './common';
import { Settings } from './settings';

export function time(name: string) {
  if (!console.time) {
    timers[name] = performance.now();
    return;
  }
  console.time(name);
  timers[name] = new Date();
}

const timers: IMap<number | Date> = {};

export function timeEnd(name: string, noLog?: boolean) {
  if (!console.timeEnd) {
    const ms = performance.now() - (timers[name] as number);
    log(`${name}: ${ms}ms`);
    return;
  }
  const ms = new Date().getTime() - (timers[name] as Date).getTime();
  if (!noLog) {
    console.timeEnd(name);
    log(`${name}: ${ms}ms`);
  }
  delete timers[name];
  return ms;
}

export function log(str: string) {
  console.log(str);
}

export class ProcessResult {
  public facetResult!: FacetResult;
  public colorsByIndex!: RGB[];
}

/**
 *  Manages the GUI states & processes the image step by step
 */
export class ProcessManager {
  public static async process(
    settings: Settings,
    cancellationToken: CancellationToken,
    imgData: ImgData
  ): Promise<ProcessResult> {
    // reset progress

    // k-means clustering
    const kmeansImgData = await ProcessManager.processKmeansClustering(
      imgData,
      settings,
      cancellationToken
    );

    let facetResult: FacetResult = new FacetResult();

    // build color map
    const colormapResult = ColorReducer.createColorMap(kmeansImgData);

    if (settings.narrowPixelStripCleanupRuns === 0) {
      // facet building
      facetResult = await ProcessManager.processFacetBuilding(colormapResult, cancellationToken);

      // facet reduction
      await ProcessManager.processFacetReduction(
        facetResult,
        settings,
        colormapResult,
        cancellationToken
      );
    } else {
      for (let run = 0; run < settings.narrowPixelStripCleanupRuns; run++) {
        // clean up narrow pixel strips
        await ColorReducer.processNarrowPixelStripCleanup(colormapResult);

        // facet building
        facetResult = await ProcessManager.processFacetBuilding(colormapResult, cancellationToken);

        // facet reduction
        await ProcessManager.processFacetReduction(
          facetResult,
          settings,
          colormapResult,
          cancellationToken
        );

        // the colormapResult.imgColorIndices get updated as the facets are reduced, so just do a few runs of pixel cleanup
      }
    }

    // facet border tracing
    await ProcessManager.processFacetBorderTracing(facetResult, cancellationToken);

    // facet border segmentation
    await ProcessManager.processFacetBorderSegmentation(facetResult, settings, cancellationToken);

    // facet label placement
    await ProcessManager.processFacetLabelPlacement(facetResult, cancellationToken);

    // everything is now ready to generate the SVG, return the result
    const processResult = new ProcessResult();
    processResult.facetResult = facetResult;
    processResult.colorsByIndex = colormapResult.colorsByIndex;
    return processResult;
  }

  private static async processKmeansClustering(
    imgData: ImgData,
    settings: Settings,
    cancellationToken: CancellationToken
  ) {
    time('K-means clustering');
    const kmeansImgData = imgData;

    await ColorReducer.applyKMeansClustering(imgData, kmeansImgData, settings);

    timeEnd('K-means clustering');
    return kmeansImgData;
  }

  private static async processFacetBuilding(
    colormapResult: ColorMapResult,
    cancellationToken: CancellationToken
  ) {
    time('Facet building');

    const facetResult = await FacetCreator.getFacets(
      colormapResult.width,
      colormapResult.height,
      colormapResult.imgColorIndices
    );
    console.log(facetResult);

    timeEnd('Facet building');
    return facetResult;
  }

  private static async processFacetReduction(
    facetResult: FacetResult,
    settings: Settings,
    colormapResult: ColorMapResult,
    cancellationToken: CancellationToken
  ) {
    time('Facet reduction');
    await FacetReducer.reduceFacets(
      settings.removeFacetsSmallerThanNrOfPoints,
      settings.removeFacetsFromLargeToSmall,
      settings.maximumNumberOfFacets,
      colormapResult.colorsByIndex,
      facetResult,
      colormapResult.imgColorIndices
    );

    timeEnd('Facet reduction');
  }

  private static async processFacetBorderTracing(
    facetResult: FacetResult,
    cancellationToken: CancellationToken
  ) {
    time('Facet border tracing');
    await FacetTracer.buildFacetBorderPaths(facetResult);

    timeEnd('Facet border tracing');
  }

  private static async processFacetBorderSegmentation(
    facetResult: FacetResult,
    settings: Settings,
    cancellationToken: CancellationToken
  ) {
    time('Facet border segmentation');
    await FacetBorderSegmenter.buildFacetBorderSegments(
      facetResult,
      settings.nrOfTimesToHalveBorderSegments
    );

    timeEnd('Facet border segmentation');
    return facetResult;
  }

  private static async processFacetLabelPlacement(
    facetResult: FacetResult,
    cancellationToken: CancellationToken
  ) {
    time('Facet label placement');

    await FacetLabelPlacer.buildFacetLabelBounds(facetResult);

    timeEnd('Facet label placement');
  }
}
