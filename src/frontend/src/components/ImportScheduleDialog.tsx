import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCopy,
  Eye,
  FileText,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import type { PartInput } from "../backend.d";
import { useBulkAddParts } from "../hooks/useQueries";

// ── CDN loaders ───────────────────────────────────────────────────────────────
const PDFJS_CDN =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs";
const PDFJS_WORKER_CDN =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs";
const MAMMOTH_CDN =
  "https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js";

// ── Section mapping ───────────────────────────────────────────────────────────
const KNOWN_SECTIONS = [
  "Treasures from God's Word",
  "Apply Yourself to the Field Ministry",
  "Living as Christians",
] as const;

type KnownSection = (typeof KNOWN_SECTIONS)[number];

function mapSection(raw: string): KnownSection | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  if (s.includes("treasure") || s.includes("god"))
    return "Treasures from God's Word";
  if (s.includes("apply") || s.includes("field") || s.includes("ministry"))
    return "Apply Yourself to the Field Ministry";
  if (s.includes("living") || s.includes("christian"))
    return "Living as Christians";
  return null;
}

// ── Types ─────────────────────────────────────────────────────────────────────
interface ParsedPart {
  section: KnownSection;
  title: string;
  durationMinutes: number;
  publisher: string;
}

interface ParseWarning {
  line: number;
  content: string;
  reason: string;
}

interface ParseResult {
  parts: ParsedPart[];
  warnings: ParseWarning[];
}

// ── Pipe-format parser (Paste Text tab) ──────────────────────────────────────
function parseSchedule(input: string): ParseResult {
  const lines = input.split("\n");
  const parts: ParsedPart[] = [];
  const warnings: ParseWarning[] = [];

  lines.forEach((rawLine, idx) => {
    const lineNum = idx + 1;
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) return;

    const cols = line.split("|").map((c) => c.trim());
    const [
      rawSection = "",
      rawTitle = "",
      rawDuration = "",
      rawPublisher = "",
    ] = cols;

    if (!rawTitle) {
      warnings.push({
        line: lineNum,
        content: rawLine,
        reason: "Part title is empty",
      });
      return;
    }

    const durationMinutes = Number.parseInt(rawDuration, 10);
    if (Number.isNaN(durationMinutes) || durationMinutes < 1) {
      warnings.push({
        line: lineNum,
        content: rawLine,
        reason: `Invalid duration "${rawDuration}" — must be a positive integer`,
      });
      return;
    }

    const section = mapSection(rawSection);
    if (!section) {
      warnings.push({
        line: lineNum,
        content: rawLine,
        reason: `Unknown section "${rawSection}"`,
      });
      return;
    }

    parts.push({
      section,
      title: rawTitle,
      durationMinutes,
      publisher: rawPublisher,
    });
  });

  return { parts, warnings };
}

// ── Smart parser for raw extracted text ──────────────────────────────────────
const DURATION_RE = /\(?\s*(\d{1,3})\s*min(?:utes?|s?)\.?\s*\)?/i;

const KEYWORD_DEFAULTS: Record<string, number> = {
  song: 5,
  prayer: 1,
  "opening song": 5,
  "closing song": 5,
  "bible reading": 4,
  "concluding comments": 3,
  "congregation bible study": 30,
  "local needs": 15,
};

function getKeywordDuration(title: string): number | null {
  const t = title.toLowerCase();
  for (const [kw, mins] of Object.entries(KEYWORD_DEFAULTS)) {
    if (t.includes(kw)) return mins;
  }
  return null;
}

const SKIP_PATTERNS = [
  /jehovah'?s?\s*witnesses/i,
  /jw\.org/i,
  /^\d+$/,
  /^\s*$/,
  /meeting\s*workbook/i,
  /week\s*of\b/i,
  /program\s*outline/i,
];

function shouldSkipLine(line: string): boolean {
  return SKIP_PATTERNS.some((re) => re.test(line.trim()));
}

function detectSectionHeading(line: string): KnownSection | null {
  const l = line.trim().toLowerCase();
  if (l.length > 80) return null;
  if (l.includes("treasure")) return "Treasures from God's Word";
  if (l.includes("apply") || l.includes("field ministry"))
    return "Apply Yourself to the Field Ministry";
  if (l.includes("living as")) return "Living as Christians";
  return null;
}

function smartParseText(rawText: string): ParsedPart[] {
  const lines = rawText.split(/\r?\n/);
  const parts: ParsedPart[] = [];
  let currentSection: KnownSection | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (shouldSkipLine(line)) continue;

    const detected = detectSectionHeading(line);
    if (detected) {
      currentSection = detected;
      continue;
    }

    const durationMatch = DURATION_RE.exec(line);
    let durationMinutes: number | null = durationMatch
      ? Number.parseInt(durationMatch[1], 10)
      : null;

    let title = line
      .replace(DURATION_RE, "")
      .replace(/^[\s\-•*·▪▸►→]+/, "")
      .replace(/^\d+[\.\)]\s*/, "")
      .trim();

    if (!title) continue;

    if (durationMinutes === null) {
      durationMinutes = getKeywordDuration(title);
    }
    if (durationMinutes === null) continue;

    if (!currentSection) {
      const inferred = mapSection(title);
      if (inferred) {
        currentSection = inferred;
        continue;
      }
      currentSection = "Treasures from God's Word";
    }

    parts.push({
      section: currentSection,
      title,
      durationMinutes,
      publisher: "",
    });
  }

  return parts;
}

// ── PDF extractor ─────────────────────────────────────────────────────────────
async function extractTextFromPdf(arrayBuffer: ArrayBuffer): Promise<string> {
  type PdfPage = { getTextContent: () => Promise<{ items: unknown[] }> };
  type PdfDoc = { numPages: number; getPage: (n: number) => Promise<PdfPage> };
  type PdfjsLib = {
    GlobalWorkerOptions: { workerSrc: string };
    getDocument: (opts: unknown) => { promise: Promise<PdfDoc> };
  };
  const pdfjsLib = (await import(/* @vite-ignore */ PDFJS_CDN)) as PdfjsLib;
  pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages: string[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const tc = await page.getTextContent();
    const text = tc.items
      .map((item) =>
        item !== null && typeof item === "object" && "str" in item
          ? (item as { str: string }).str
          : "",
      )
      .join(" ");
    pages.push(text);
  }
  return pages.join("\n");
}

// ── DOCX extractor ────────────────────────────────────────────────────────────
async function extractTextFromDocx(arrayBuffer: ArrayBuffer): Promise<string> {
  await new Promise<void>((resolve, reject) => {
    if ((window as unknown as Record<string, unknown>).mammoth) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = MAMMOTH_CDN;
    script.onload = () => resolve();
    script.onerror = reject;
    document.head.appendChild(script);
  });
  const mammoth = (
    window as unknown as Record<
      string,
      {
        extractRawText: (opts: { arrayBuffer: ArrayBuffer }) => Promise<{
          value: string;
        }>;
      }
    >
  ).mammoth;
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

// ── Sample ────────────────────────────────────────────────────────────────────
const SAMPLE_SCHEDULE = `# Paste your weekly schedule below.
# Format: Section | Part Title | Duration (minutes) | Publisher (optional)

Treasures from God's Word | Opening Song & Prayer | 5 | Brother Jones
Treasures from God's Word | Treasures Talk | 10 | Brother Smith
Treasures from God's Word | Spiritual Gems | 8 |
Treasures from God's Word | Bible Reading | 4 | Sister Williams
Apply Yourself to the Field Ministry | Apply Yourself Part 1 | 4 | Sister Davis
Apply Yourself to the Field Ministry | Apply Yourself Part 2 | 4 | Brother Harris
Apply Yourself to the Field Ministry | Apply Yourself Part 3 | 4 | Sister Taylor
Living as Christians | Living as Christians Talk 1 | 15 | Brother Anderson
Living as Christians | Congregation Bible Study | 30 | Brother Wilson
Living as Christians | Review / Preview / CBS Comments | 3 |
Living as Christians | Closing Song & Prayer | 5 |`;

// ── Section badge helpers ─────────────────────────────────────────────────────
function sectionBadgeClass(section: KnownSection): string {
  switch (section) {
    case "Treasures from God's Word":
      return "section-badge-treasures";
    case "Apply Yourself to the Field Ministry":
      return "section-badge-apply";
    case "Living as Christians":
      return "section-badge-living";
  }
}

function sectionShortLabel(section: KnownSection): string {
  switch (section) {
    case "Treasures from God's Word":
      return "Treasures";
    case "Apply Yourself to the Field Ministry":
      return "Apply Yourself";
    case "Living as Christians":
      return "Living as Christians";
  }
}

// ── Preview table ─────────────────────────────────────────────────────────────
function PreviewTable({ parts }: { parts: ParsedPart[] }) {
  if (parts.length === 0) return null;
  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="text-xs w-[120px]">Section</TableHead>
            <TableHead className="text-xs">Part Title</TableHead>
            <TableHead className="text-xs w-[60px] text-right">Min</TableHead>
            <TableHead className="text-xs w-[120px]">Publisher</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {parts.map((part, i) => (
            <TableRow key={`${part.section}-${part.title}-${i}`}>
              <TableCell className="py-2">
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${sectionBadgeClass(part.section)}`}
                >
                  {sectionShortLabel(part.section)}
                </span>
              </TableCell>
              <TableCell className="py-2 text-xs font-medium">
                {part.title}
              </TableCell>
              <TableCell className="py-2 text-xs text-right tabular-nums font-timer">
                {part.durationMinutes}
              </TableCell>
              <TableCell className="py-2 text-xs text-muted-foreground">
                {part.publisher || <span className="italic">—</span>}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

// ── Props ─────────────────────────────────────────────────────────────────────
interface ImportScheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meetingId: bigint;
  existingPartsCount: number;
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function ImportScheduleDialog({
  open,
  onOpenChange,
  meetingId,
  existingPartsCount,
}: ImportScheduleDialogProps) {
  const bulkAddParts = useBulkAddParts();

  // Paste tab state
  const [scheduleText, setScheduleText] = useState("");
  const [pasteParseResult, setPasteParseResult] = useState<ParseResult | null>(
    null,
  );

  // Upload tab state
  const [droppingFile, setDroppingFile] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [fileExtracting, setFileExtracting] = useState(false);
  const [fileParsedParts, setFileParsedParts] = useState<ParsedPart[] | null>(
    null,
  );
  const [fileError, setFileError] = useState<string | null>(null);

  // Shared
  const [isImporting, setIsImporting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── File processing ──────────────────────────────────────────────────────────
  const processFile = useCallback(async (file: File) => {
    setSelectedFileName(file.name);
    setFileParsedParts(null);
    setFileError(null);
    setFileExtracting(true);

    try {
      const arrayBuffer = await file.arrayBuffer();
      let rawText = "";

      const ext = file.name.toLowerCase();
      if (ext.endsWith(".pdf") || file.type === "application/pdf") {
        rawText = await extractTextFromPdf(arrayBuffer);
      } else if (
        ext.endsWith(".docx") ||
        ext.endsWith(".doc") ||
        file.type.includes("wordprocessingml") ||
        file.type.includes("msword")
      ) {
        rawText = await extractTextFromDocx(arrayBuffer);
      } else {
        setFileError(
          "Unsupported file type. Please upload a PDF or Word document (.pdf, .doc, .docx).",
        );
        return;
      }

      const parsed = smartParseText(rawText);
      if (parsed.length === 0) {
        setFileError(
          "Could not parse any parts from this document. Try the Paste Text tab with manual formatting.",
        );
        return;
      }
      setFileParsedParts(parsed);
    } catch (err) {
      console.error("File extraction error:", err);
      setFileError(
        "Failed to read the document. The file may be corrupted or password-protected.",
      );
    } finally {
      setFileExtracting(false);
    }
  }, []);

  // ── Drag & drop ──────────────────────────────────────────────────────────────
  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    setDroppingFile(true);
  }
  function handleDragLeave() {
    setDroppingFile(false);
  }
  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDroppingFile(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }
  function handleFileInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = "";
  }
  function handleClearFile() {
    setSelectedFileName(null);
    setFileParsedParts(null);
    setFileError(null);
  }

  // ── Paste tab helpers ────────────────────────────────────────────────────────
  function handleLoadSample() {
    setScheduleText(SAMPLE_SCHEDULE);
    setPasteParseResult(null);
  }
  function handleParsePreview() {
    setPasteParseResult(parseSchedule(scheduleText));
  }

  // ── Import ───────────────────────────────────────────────────────────────────
  async function handleImport(parts: ParsedPart[]) {
    if (parts.length === 0) return;
    setIsImporting(true);
    try {
      const partsInput: PartInput[] = parts.map((p, idx) => ({
        section: p.section,
        partTitle: p.title,
        durationMinutes: BigInt(p.durationMinutes),
        publisher: p.publisher,
        sortOrder: BigInt(existingPartsCount + idx + 1),
      }));

      await bulkAddParts.mutateAsync({ meetingId, partsInput });

      toast.success(
        `${parts.length} part${parts.length !== 1 ? "s" : ""} imported!`,
      );
      // Reset
      setScheduleText("");
      setPasteParseResult(null);
      setSelectedFileName(null);
      setFileParsedParts(null);
      setFileError(null);
      onOpenChange(false);
    } catch {
      toast.error("Import failed — please try again");
    } finally {
      setIsImporting(false);
    }
  }

  function handleClose() {
    if (isImporting) return;
    onOpenChange(false);
  }

  const pasteValidCount = pasteParseResult?.parts.length ?? 0;
  const pasteWarnCount = pasteParseResult?.warnings.length ?? 0;
  const fileValidCount = fileParsedParts?.length ?? 0;
  const anyValidParts = fileValidCount > 0 || pasteValidCount > 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col gap-0 p-0">
        {/* Header */}
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border shrink-0">
          <DialogTitle className="font-display text-lg">
            Import Schedule
          </DialogTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Upload your weekly outline document or paste the schedule manually.
          </p>
        </DialogHeader>

        {/* Tabs */}
        <div className="flex-1 overflow-y-auto min-h-0">
          <Tabs defaultValue="upload" className="flex flex-col">
            <div className="px-6 pt-4 border-b border-border">
              <TabsList className="w-full grid grid-cols-2">
                <TabsTrigger value="upload" className="gap-2">
                  <Upload className="h-3.5 w-3.5" />
                  Upload File
                </TabsTrigger>
                <TabsTrigger value="paste" className="gap-2">
                  <ClipboardCopy className="h-3.5 w-3.5" />
                  Paste Text
                </TabsTrigger>
              </TabsList>
            </div>

            {/* ── Upload File tab ── */}
            <TabsContent value="upload" className="px-6 py-4 space-y-4">
              {!selectedFileName ? (
                <button
                  type="button"
                  aria-label="Drop zone for PDF or Word document"
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed cursor-pointer py-12 px-6 text-center transition-all duration-200 select-none w-full ${
                    droppingFile
                      ? "border-primary bg-primary/5 scale-[1.01]"
                      : "border-border bg-muted/20 hover:border-primary/50 hover:bg-muted/40"
                  }`}
                >
                  <div
                    className={`rounded-full p-4 transition-colors ${droppingFile ? "bg-primary/10" : "bg-muted"}`}
                  >
                    <FileText
                      className={`h-8 w-8 transition-colors ${droppingFile ? "text-primary" : "text-muted-foreground"}`}
                    />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Drop your PDF or Word document here
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      or{" "}
                      <span className="text-primary font-medium underline underline-offset-2">
                        click to browse
                      </span>{" "}
                      — .pdf, .doc, .docx accepted
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="sr-only"
                    onChange={handleFileInputChange}
                  />
                </button>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3">
                  <div className="rounded-lg bg-primary/10 p-2.5">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {selectedFileName}
                    </p>
                    {fileExtracting && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Reading document…
                      </p>
                    )}
                    {!fileExtracting && fileParsedParts && (
                      <p className="text-xs text-emerald-600 flex items-center gap-1.5 mt-0.5">
                        <CheckCircle2 className="h-3 w-3" />
                        {fileValidCount} part{fileValidCount !== 1 ? "s" : ""}{" "}
                        found
                      </p>
                    )}
                    {!fileExtracting && fileError && (
                      <p className="text-xs text-destructive flex items-center gap-1.5 mt-0.5">
                        <AlertCircle className="h-3 w-3" />
                        Parsing failed
                      </p>
                    )}
                  </div>
                  {!fileExtracting && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
                      onClick={handleClearFile}
                      aria-label="Remove file"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              )}

              {fileError && (
                <div className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
                  <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                  <p className="text-sm text-destructive">{fileError}</p>
                </div>
              )}

              {fileParsedParts && fileParsedParts.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-1 text-xs font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {fileValidCount} part{fileValidCount !== 1 ? "s" : ""}{" "}
                      ready to import
                    </span>
                  </div>
                  <PreviewTable parts={fileParsedParts} />
                  <p className="text-xs text-muted-foreground">
                    Publisher names can be assigned after import.
                  </p>
                </div>
              )}

              {fileParsedParts && fileParsedParts.length > 0 && (
                <Button
                  type="button"
                  onClick={() => handleImport(fileParsedParts)}
                  disabled={isImporting}
                  className="w-full gap-2"
                >
                  {isImporting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Importing…
                    </>
                  ) : (
                    <>
                      Import {fileValidCount} Part
                      {fileValidCount !== 1 ? "s" : ""}
                    </>
                  )}
                </Button>
              )}
            </TabsContent>

            {/* ── Paste Text tab ── */}
            <TabsContent value="paste" className="px-6 py-4 space-y-4">
              <div className="rounded-lg border border-border bg-muted/40 p-4 text-xs space-y-2">
                <p className="font-semibold text-foreground">
                  Format each line as:
                </p>
                <code className="block font-mono text-muted-foreground bg-background rounded px-2 py-1.5">
                  Section | Part Title | Duration (minutes) | Publisher
                  (optional)
                </code>
                <p className="font-semibold text-foreground pt-1">
                  Valid sections:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {KNOWN_SECTIONS.map((s) => (
                    <span
                      key={s}
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${sectionBadgeClass(s)}`}
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <p className="text-muted-foreground pt-1">
                  Lines starting with{" "}
                  <code className="bg-background rounded px-1">#</code> are
                  ignored.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="schedule-text"
                    className="text-sm font-medium text-foreground"
                  >
                    Schedule Text
                  </label>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
                    onClick={handleLoadSample}
                  >
                    <ClipboardCopy className="h-3 w-3" />
                    Load Sample
                  </Button>
                </div>
                <Textarea
                  id="schedule-text"
                  value={scheduleText}
                  onChange={(e) => {
                    setScheduleText(e.target.value);
                    setPasteParseResult(null);
                  }}
                  placeholder={`Treasures from God's Word | Treasures Talk | 10 | Brother Smith\n...`}
                  rows={8}
                  className="font-mono text-xs resize-y min-h-[160px]"
                />
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full gap-2"
                onClick={handleParsePreview}
                disabled={!scheduleText.trim()}
              >
                <Eye className="h-4 w-4" />
                Parse Preview
              </Button>

              {pasteParseResult !== null && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    {pasteValidCount > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-1 text-xs font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {pasteValidCount} valid part
                        {pasteValidCount !== 1 ? "s" : ""}
                      </span>
                    )}
                    {pasteWarnCount > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-800 px-2.5 py-1 text-xs font-medium">
                        <AlertCircle className="h-3.5 w-3.5" />
                        {pasteWarnCount} line{pasteWarnCount !== 1 ? "s" : ""}{" "}
                        skipped
                      </span>
                    )}
                    {pasteValidCount === 0 && pasteWarnCount === 0 && (
                      <span className="text-sm text-muted-foreground">
                        No content found.
                      </span>
                    )}
                  </div>

                  {pasteValidCount > 0 && (
                    <PreviewTable parts={pasteParseResult.parts} />
                  )}

                  {pasteWarnCount > 0 && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 overflow-hidden">
                      <div className="px-3 py-2 border-b border-amber-200">
                        <p className="text-xs font-semibold text-amber-800">
                          Skipped lines
                        </p>
                      </div>
                      <div className="divide-y divide-amber-200">
                        {pasteParseResult.warnings.map((w) => (
                          <div
                            key={`warn-${w.line}`}
                            className="px-3 py-2 space-y-0.5"
                          >
                            <div className="flex items-center gap-2">
                              <Badge
                                variant="outline"
                                className="text-[10px] h-4 px-1.5 border-amber-300 text-amber-700"
                              >
                                Line {w.line}
                              </Badge>
                              <p className="text-xs text-amber-700">
                                {w.reason}
                              </p>
                            </div>
                            {w.content.trim() && (
                              <p className="text-[10px] font-mono text-amber-600/70 pl-1 truncate">
                                {w.content}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {pasteValidCount > 0 && (
                    <Button
                      type="button"
                      onClick={() => handleImport(pasteParseResult.parts)}
                      disabled={isImporting}
                      className="w-full gap-2"
                    >
                      {isImporting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Importing…
                        </>
                      ) : (
                        <>
                          Import {pasteValidCount} Part
                          {pasteValidCount !== 1 ? "s" : ""}
                        </>
                      )}
                    </Button>
                  )}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Footer */}
        <DialogFooter className="px-6 py-4 border-t border-border bg-muted/20 gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isImporting}
          >
            {anyValidParts ? "Cancel" : "Close"}
          </Button>
          {!anyValidParts && (
            <p className="text-xs text-muted-foreground self-center">
              Upload a file or parse text to enable import
            </p>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
