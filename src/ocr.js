import { createWorker } from 'tesseract.js';
import workerPath from 'tesseract.js/dist/worker.min.js?url';
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
import englishData from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url';

export async function extractText(image, language, onProgress) {
  const langPath = language ? undefined : new URL('.', new URL(englishData, location.href)).href;
  let worker;
  let timer;
  let finished = false;
  try {
    let fail;
    const failure = new Promise((_, reject) => {
      fail = error => reject(new Error(String(error)));
      timer = setTimeout(() => {
        fail('Image recognition timed out.');
      }, 18000);
    });
    const task = (async () => {
      worker = await createWorker(language || 'eng', 1, {
        workerPath,
        corePath,
        langPath,
        workerBlobURL: false,
        logger: event => {
          if (!finished && event.status === 'recognizing text') onProgress(event.progress);
        },
        errorHandler: fail,
      });
      if (finished) {
        await worker.terminate();
        return '';
      }
      const { data } = await worker.recognize(image);
      return data.text.trim();
    })();
    return await Promise.race([task, failure]);
  } finally {
    finished = true;
    clearTimeout(timer);
    if (worker) await worker.terminate();
  }
}
