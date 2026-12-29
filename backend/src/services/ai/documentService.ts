import path from "node:path";
import * as mammoth from "mammoth";
import TurndownService from "turndown";

import { AppError } from "../../utils/AppError";

// ==================================================
// 1. TYPES
// ==================================================

export interface UploadedDocument {
  originalname: string;
  buffer: Buffer;
}

type DocumentType = "pdf" | "docx";

// ==================================================
// 2. ERROR MESSAGES
// ==================================================

const ERRORS = {
  missing: "Please upload a PDF or DOCX file.",

  unsupported: "Only PDF and DOCX files are supported.",

  empty: "The document is empty or contains no readable text.",

  pdfUnreadable:
    "Cannot read PDF. The file may be scanned, damaged, or password-protected.",

  docxUnreadable:
    "Cannot read DOCX. The file may be damaged or invalid.",
};

// ==================================================
// 3. FILE VALIDATION
// ==================================================

function detectDocumentType(
  file: UploadedDocument,
): DocumentType {
  if (
    !file ||
    typeof file.originalname !== "string" ||
    !Buffer.isBuffer(file.buffer)
  ) {
    throw AppError.badRequest(ERRORS.missing);
  }

  const extension = path
    .extname(file.originalname)
    .toLowerCase();

  if (extension !== ".pdf" && extension !== ".docx") {
    throw AppError.badRequest(ERRORS.unsupported);
  }

  if (file.buffer.length === 0) {
    throw AppError.badRequest(ERRORS.empty);
  }

  if (extension === ".pdf") {
    const signature = file.buffer
      .subarray(0, 5)
      .toString("ascii");

    if (signature !== "%PDF-") {
      throw AppError.badRequest(ERRORS.unsupported);
    }

    return "pdf";
  }

  // DOCX files are ZIP containers.
  const signature = file.buffer
    .subarray(0, 4)
    .toString("hex");

  if (signature !== "504b0304") {
    throw AppError.badRequest(ERRORS.unsupported);
  }

  return "docx";
}

// ==================================================
// 4. NORMALIZE EXTRACTED MARKDOWN
// ==================================================

function normalizeMarkdown(markdown: string): string {
  const normalized = markdown
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();

  // Reject documents without usable letters or numbers.
  if (!/[\p{L}\p{N}]/u.test(normalized)) {
    throw AppError.badRequest(ERRORS.empty);
  }

  return normalized;
}

// ==================================================
// 5. LOAD PDF.JS
// ==================================================

// The backend compiles to CommonJS.
//
// TypeScript normally converts dynamic import() into
// require() when compiling CommonJS modules.
//
// PDF.js is an ES module, so we preserve native
// dynamic import at runtime.
//
// The module path is a fixed constant, never
// constructed from user input.

const loadPdfJs = new Function(
  "return import('pdfjs-dist/legacy/build/pdf.mjs')",
) as () => Promise<typeof import("pdfjs-dist")>;

// ==================================================
// 6. PDF -> MARKDOWN
// ==================================================

async function extractPdfMarkdown(
  buffer: Buffer,
): Promise<string> {
  const pdfjs = await loadPdfJs();

  let loadingTask:
    | ReturnType<typeof pdfjs.getDocument>
    | undefined;

  try {
    loadingTask = pdfjs.getDocument({
      data: Uint8Array.from(buffer),
      useSystemFonts: true,
    });

    const pdf = await loadingTask.promise;

    const pages: string[] = [];

    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {
      const page = await pdf.getPage(pageNumber);

      const textContent = await page.getTextContent();

      const lines: string[] = [];

      let currentLine = "";
      let previousY: number | null = null;
      let previousRight: number | null = null;

      const flushLine = (): void => {
        const line = currentLine.trim();

        if (line) {
          lines.push(
            line.replace(/^[•●▪]\s*/, "- "),
          );
        }

        currentLine = "";
        previousY = null;
        previousRight = null;
      };

      for (const item of textContent.items) {
        if (!("str" in item)) {
          continue;
        }

        const value = item.str;
        const x = item.transform[4];
        const y = item.transform[5];

        // Detect a new line using vertical position.
        if (
          previousY !== null &&
          Math.abs(y - previousY) > 2
        ) {
          flushLine();
        }

        // Preserve spaces between separated text runs.
        if (
          currentLine.length > 0 &&
          value.length > 0 &&
          previousRight !== null &&
          x > previousRight + 1.5 &&
          !/\s$/.test(currentLine) &&
          !/^\s/.test(value)
        ) {
          currentLine += " ";
        }

        currentLine += value;

        previousY = y;
        previousRight = x + item.width;

        if (item.hasEOL) {
          flushLine();
        }
      }

      flushLine();

      const pageText = lines.join("\n").trim();

      if (pageText) {
        pages.push(pageText);
      }

      page.cleanup();
    }

    return normalizeMarkdown(
      pages.join("\n\n---\n\n"),
    );
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw AppError.badRequest(ERRORS.pdfUnreadable);
  } finally {
    if (loadingTask) {
      await loadingTask.destroy();
    }
  }
}

// ==================================================
// 7. DOCX -> HTML -> MARKDOWN
// ==================================================

async function extractDocxMarkdown(
  buffer: Buffer,
): Promise<string> {
  try {
    const result = await mammoth.convertToHtml(
      { buffer },
      {
        externalFileAccess: false,
      },
    );

    const turndown = new TurndownService({
      headingStyle: "atx",
      bulletListMarker: "-",
      codeBlockStyle: "fenced",
    });

    // Do not include embedded images or media
    // in the Markdown sent to the LLM.
    turndown.remove([
      "img",
      "script",
      "style",
      "iframe",
      "object",
      "embed",
      "video",
      "audio",
    ]);

    const markdown = turndown.turndown(result.value);

    return normalizeMarkdown(markdown);
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw AppError.badRequest(ERRORS.docxUnreadable);
  }
}

// ==================================================
// 8. PUBLIC SERVICE FUNCTION
// ==================================================

export async function extractDocumentToMarkdown(
  file: UploadedDocument,
): Promise<string> {
  const documentType = detectDocumentType(file);

  if (documentType === "pdf") {
    return extractPdfMarkdown(file.buffer);
  }

  return extractDocxMarkdown(file.buffer);
}
