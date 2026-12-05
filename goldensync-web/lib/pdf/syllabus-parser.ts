/**
 * WHAT: Reads text out of a syllabus PDF on the server.
 * HOW: Checks size/pages/min text via `limits`, dynamically loads pdf-parse.
 * SCREEN: Add Subject / ingest uses the text to prefill fields.
 * KEEP: Server-only import. Never import this from client components.
 * RISK: High — PDF parsing and size limits; ask a developer before changing.
 *
 * SyllabusParser — server-side PDF text extract (Q-002 APPROVED).
 * RULE: import only from Route Handlers / server modules — never client.
 *
 * pdf-parse must stay out of the webpack graph (see next.config serverExternalPackages)
 * and is loaded via dynamic import so Next never evaluates the broken ESM interop path.
 */

import { limits } from "@/lib/config/limits";

export type SyllabusParseResult = {
  ok: true;
  text: string;
  pages: number;
  /** First non-empty lines — proto form prefill hints. */
  previewLines: string[];
};

export type SyllabusParseError = {
  ok: false;
  code:
    | "invalid"
    | "toolarge"
    | "encrypted"
    | "scanned"
    | "timeout"
    | "error";
  message: string;
};

/**
 * Parse a PDF buffer with pdf-parse. Call from server only.
 * PDF bytes stay in memory for this request only — never written to Postgres.
 */
export async function parseSyllabusPdf(
  buffer: Buffer,
): Promise<SyllabusParseResult | SyllabusParseError> {
  if (buffer.byteLength === 0) {
    return { ok: false, code: "invalid", message: "Empty file." };
  }
  if (buffer.byteLength > limits.MAX_PDF_BYTES) {
    return {
      ok: false,
      code: "toolarge",
      message: `PDF exceeds ${Math.round(limits.MAX_PDF_BYTES / (1024 * 1024))} MB.`,
    };
  }

  try {
    /* Worker must load first — polyfills DOMMatrix via @napi-rs/canvas (Vercel Node). */
    const { CanvasFactory } = await import("pdf-parse/worker");
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buffer, CanvasFactory });
    const result = await parser.getText();
    await parser.destroy();

    const pages = result.total ?? 0;
    if (pages > limits.MAX_PDF_PAGES) {
      return {
        ok: false,
        code: "toolarge",
        message: `PDF exceeds ${limits.MAX_PDF_PAGES} pages.`,
      };
    }

    const text = (result.text ?? "").trim();
    if (text.length < limits.MIN_EXTRACTED_CHARS) {
      return {
        ok: false,
        code: "scanned",
        message: `Not enough extractable text (need ≥${limits.MIN_EXTRACTED_CHARS} characters; scanned PDF?).`,
      };
    }

    const previewLines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 12);

    return {
      ok: true,
      text,
      pages: pages || previewLines.length,
      previewLines,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/password|encrypt/i.test(msg)) {
      return { ok: false, code: "encrypted", message: msg };
    }
    return { ok: false, code: "error", message: msg };
  }
}
