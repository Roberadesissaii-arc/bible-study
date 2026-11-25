// Reading what the user attaches to a question (copied from LIMN): a PDF, a text file, or a picture.
// Everything is read in the browser. The Study Guide's AI reads text, so PDFs and text files are sent as text;
// a picture is shown in the chat, and the guide is told it was attached but cannot see inside it.

export type Attachment = { name: string; kind: "image" | "text"; url?: string; text?: string; note?: string };

const MAX_FILE = 15 * 1024 * 1024, MAX_SIDE = 1400, MAX_TEXT = 20_000, MAX_URL = 1_500_000;
const TEXT_EXT = /\.(txt|md|markdown|csv|tsv|json|html?)$/i;

/** an image (or a rendered page) as a JPEG data URL, longest side MAX_SIDE, small enough to keep */
function toJpeg(source: CanvasImageSource, w: number, h: number) {
  const k = Math.min(1, MAX_SIDE / Math.max(w, h)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(source, 0, 0, c.width, c.height);
  for (const q of [0.86, 0.75, 0.62, 0.5]) { const url = c.toDataURL("image/jpeg", q); if (url.length <= MAX_URL) return url; }
  throw new Error("That image is too detailed. Try a smaller crop.");
}

async function readPdf(file: File): Promise<Attachment> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  const pages = Math.min(doc.numPages, 12); let text = "";
  for (let i = 1; i <= pages && text.length < MAX_TEXT; i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    text += `\n[page ${i}]\n` + content.items.map((it) => ("str" in it ? it.str : "")).join(" ").replace(/\s+\n/g, "\n");
  }
  const note = `${doc.numPages} page${doc.numPages > 1 ? "s" : ""}`;
  if (text.replace(/\[page \d+\]|\s/g, "").length >= 40) return { name: file.name, kind: "text", text: text.slice(0, MAX_TEXT), note };
  throw new Error("That PDF has no readable text (it looks scanned). Try a text PDF or copy the words in.");
}

export async function readAttachment(file: File): Promise<Attachment> {
  if (file.size > MAX_FILE) throw new Error("That file is over 15 MB.");
  if (file.type.startsWith("image/")) {
    const bmp = await createImageBitmap(file).catch(() => { throw new Error("I couldn't open that image."); });
    return { name: file.name || "image", kind: "image", url: toJpeg(bmp, bmp.width, bmp.height), note: "the guide can't see inside pictures yet", text: "(A picture was attached. You cannot see images: say so briefly and ask the user to describe it or type the verse.)" };
  }
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) return readPdf(file);
  if (file.type.startsWith("text/") || /json|csv|xml/.test(file.type) || TEXT_EXT.test(file.name)) {
    const text = await file.text();
    return { name: file.name, kind: "text", text: text.slice(0, MAX_TEXT), note: text.length > MAX_TEXT ? "first part only" : undefined };
  }
  throw new Error("I can read PDFs, text files and pictures.");
}
