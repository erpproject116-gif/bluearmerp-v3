/**
 * Bill / receipt OCR client (Phase 1 Smart Bill Import).
 *
 * Spike A decision: bill-specific fork of low-level Tesseract/PDF canvas patterns
 * from quotation/rfqDocumentOcr.ts. Does not import RFQ types or change Smart RFQ.
 * PDF + common images only (no spreadsheet/DOCX).
 */
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { createWorker, OEM, type Worker } from "tesseract.js";
import tessWorkerUrl from "tesseract.js/dist/worker.min.js?url";

GlobalWorkerOptions.workerSrc = pdfWorker;

export type BillOcrWord = {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type BillOcrPage = {
  page: number;
  text: string;
  words: BillOcrWord[];
  width: number;
  height: number;
};

export type BillOcrProgress = {
  phase: "pdf" | "ocr";
  page: number;
  totalPages: number;
  message: string;
};

/** Browser OCR page cap for bills (receipts are short). */
export const BILL_CLIENT_OCR_PAGE_MAX = 20;

const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"]);

let ocrWorkerPromise: Promise<Worker> | null = null;

function isPdf(file: File) {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

function isImage(file: File) {
  return IMAGE_TYPES.has(file.type) || /\.(png|jpe?g|webp|gif)$/i.test(file.name);
}

async function getOcrWorker(): Promise<Worker> {
  if (!ocrWorkerPromise) {
    ocrWorkerPromise = createWorker("eng", OEM.LSTM_ONLY, {
      workerPath: tessWorkerUrl,
      workerBlobURL: false,
      corePath: "/tess/tesseract-core",
      langPath: "/tess/lang",
      gzip: false,
    });
  }
  return ocrWorkerPromise;
}

type OcrWordsResult = { text: string; words: BillOcrWord[]; width: number; height: number };

async function ocrCanvas(canvas: HTMLCanvasElement, onStatus?: (msg: string) => void): Promise<OcrWordsResult> {
  const worker = await getOcrWorker();
  onStatus?.("Recognizing text…");
  const { data } = await worker.recognize(canvas);
  const words: BillOcrWord[] = [];
  for (const block of data.blocks ?? []) {
    for (const para of block.paragraphs ?? []) {
      for (const line of para.lines ?? []) {
        for (const w of line.words ?? []) {
          const t = w.text?.trim();
          if (!t) continue;
          words.push({
            text: t,
            x: w.bbox.x0,
            y: w.bbox.y0,
            w: Math.max(1, w.bbox.x1 - w.bbox.x0),
            h: Math.max(1, w.bbox.y1 - w.bbox.y0),
          });
        }
      }
    }
  }
  return {
    text: data.text ?? "",
    words,
    width: canvas.width,
    height: canvas.height,
  };
}

async function ocrImageFile(file: File, onStatus?: (msg: string) => void): Promise<OcrWordsResult> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error(`Failed to load image: ${file.name}`));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas not supported.");
    ctx.drawImage(img, 0, 0);
    return await ocrCanvas(canvas, onStatus);
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function renderPdfPageToCanvas(page: import("pdfjs-dist").PDFPageProxy): Promise<HTMLCanvasElement> {
  const viewport = page.getViewport({ scale: 2 });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported.");
  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  return canvas;
}

async function extractPdfPages(
  file: File,
  onProgress?: (p: BillOcrProgress) => void,
): Promise<BillOcrPage[]> {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await getDocument({ data }).promise;
  const total = Math.min(pdf.numPages, BILL_CLIENT_OCR_PAGE_MAX);
  if (pdf.numPages > BILL_CLIENT_OCR_PAGE_MAX) {
    throw new Error(
      `This PDF has ${pdf.numPages} pages. Use at most ${BILL_CLIENT_OCR_PAGE_MAX} pages for bill scan.`,
    );
  }
  const pages: BillOcrPage[] = [];
  for (let i = 1; i <= total; i++) {
    onProgress?.({
      phase: "pdf",
      page: i,
      totalPages: total,
      message: `Reading PDF page ${i} of ${total}…`,
    });
    const page = await pdf.getPage(i);
    const canvas = await renderPdfPageToCanvas(page);
    onProgress?.({
      phase: "ocr",
      page: i,
      totalPages: total,
      message: `OCR on PDF page ${i}…`,
    });
    const ocr = await ocrCanvas(canvas);
    pages.push({
      page: i,
      text: ocr.text,
      words: ocr.words,
      width: ocr.width,
      height: ocr.height,
    });
  }
  return pages;
}

/** Extract OCR pages from a supplier invoice / receipt upload. */
export async function extractBillDocumentPages(
  files: File[],
  onProgress?: (p: BillOcrProgress) => void,
): Promise<BillOcrPage[]> {
  if (!files.length) throw new Error("Choose a PDF or photo of the supplier invoice.");
  const pages: BillOcrPage[] = [];
  let pageOffset = 0;
  for (const file of files) {
    if (isPdf(file)) {
      const pdfPages = await extractPdfPages(file, onProgress);
      for (const p of pdfPages) {
        pages.push({ ...p, page: pageOffset + p.page });
      }
      pageOffset += pdfPages.length;
      continue;
    }
    if (isImage(file)) {
      onProgress?.({
        phase: "ocr",
        page: pageOffset + 1,
        totalPages: pageOffset + 1,
        message: `OCR image ${file.name}…`,
      });
      const ocr = await ocrImageFile(file, (msg) =>
        onProgress?.({ phase: "ocr", page: pageOffset + 1, totalPages: pageOffset + 1, message: msg }),
      );
      pages.push({
        page: pageOffset + 1,
        text: ocr.text,
        words: ocr.words,
        width: ocr.width,
        height: ocr.height,
      });
      pageOffset += 1;
      continue;
    }
    throw new Error(`${file.name}: Use a PDF or image (PNG/JPEG/WebP).`);
  }
  if (!pages.length) throw new Error("No readable pages found.");
  if (pages.length > BILL_CLIENT_OCR_PAGE_MAX) {
    throw new Error(`Too many pages (max ${BILL_CLIENT_OCR_PAGE_MAX}).`);
  }
  return pages;
}
