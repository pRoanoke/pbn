/**
 * Module that provides function the GUI uses and updates the DOM accordingly
 */

import { ProcessManager, ProcessResult } from './ProcessManager';
import { CancellationToken, ImgData } from './common';
import { ClusteringColorSpace, Settings } from './settings';

let cancellationToken: CancellationToken = new CancellationToken();

export async function processImage(
  imgData: ImgData,
  settings: Settings
): Promise<ProcessResult | void> {
  try {
    cancellationToken.isCancelled = true;
    cancellationToken = new CancellationToken();
    return ProcessManager.process(settings, cancellationToken, imgData);
  } catch (e: any) {
    console.error('Error: ' + e.message + ' at ' + e.stack);
  }
}
