"use client";

import { useRef, useState, useTransition } from "react";
import {
  AlertTriangle,
  Check,
  ClipboardCopy,
  Download,
  FileSpreadsheet,
  Loader2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  importMenu,
  previewMenuImport,
  type ImportMode,
} from "@/lib/actions/menu-import";
import { aiPromptText, templateCsv } from "@/lib/menu-import-template";
import type { ParsedMenu } from "@/lib/menu-import";
import { formatPrice } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePanelI18n } from "@/components/shared/PanelI18nProvider";

const COPY = {
  en: {
    title: "Import menu",
    description: "Add a whole menu at once from an Excel or CSV file.",
    step1: "1. Get the file ready",
    step1Body: "Download the template and fill it in, or let an AI assistant (ChatGPT, Claude, Gemini) build it from a photo or PDF of the menu.",
    download: "Download template",
    copyPrompt: "Copy AI prompt",
    promptCopied: "Prompt copied. Paste it into ChatGPT together with the menu photo or PDF.",
    copyFailed: "Copying is blocked in this browser. Download the template instead.",
    step2: "2. Upload the file",
    choose: "Choose .xlsx or .csv file",
    orPaste: "…or paste the table here",
    check: "Check file",
    step3: "3. Review and import",
    summary: (c: number, i: number) => `${c} categories, ${i} items found`,
    warnings: "Rows that will be skipped or changed",
    append: "Add to the current menu",
    appendHint: "Items go into categories with the same name, or new ones.",
    replace: "Replace the whole menu",
    replaceHint: "Deletes the current categories and items in the draft first. The live menu changes only when you publish.",
    import: "Import",
    importing: "Importing…",
    done: (c: number, i: number) => `Imported ${i} items in ${c} categories. Review the draft, then publish.`,
    more: (n: number) => `+${n} more`,
    back: "Choose another file",
  },
  tr: {
    title: "Menü içe aktar",
    description: "Tüm menüyü Excel veya CSV dosyasından tek seferde ekleyin.",
    step1: "1. Dosyayı hazırlayın",
    step1Body: "Şablonu indirip doldurun ya da bir yapay zekâ asistanından (ChatGPT, Claude, Gemini) menü fotoğrafı veya PDF'inden dosyayı hazırlamasını isteyin.",
    download: "Şablonu indir",
    copyPrompt: "Yapay zekâ komutunu kopyala",
    promptCopied: "Komut kopyalandı. ChatGPT'ye menü fotoğrafı veya PDF ile birlikte yapıştırın.",
    copyFailed: "Bu tarayıcı kopyalamaya izin vermiyor. Bunun yerine şablonu indirin.",
    step2: "2. Dosyayı yükleyin",
    choose: ".xlsx veya .csv dosyası seç",
    orPaste: "…veya tabloyu buraya yapıştırın",
    check: "Dosyayı kontrol et",
    step3: "3. Kontrol edin ve içe aktarın",
    summary: (c: number, i: number) => `${c} kategori, ${i} ürün bulundu`,
    warnings: "Atlanacak veya değiştirilecek satırlar",
    append: "Mevcut menüye ekle",
    appendHint: "Ürünler aynı isimli kategorilere ya da yeni kategorilere eklenir.",
    replace: "Tüm menüyü değiştir",
    replaceHint: "Önce taslaktaki mevcut kategori ve ürünleri siler. Canlı menü ancak yayınladığınızda değişir.",
    import: "İçe aktar",
    importing: "Aktarılıyor…",
    done: (c: number, i: number) => `${c} kategoride ${i} ürün aktarıldı. Taslağı kontrol edip yayınlayın.`,
    more: (n: number) => `+${n} ürün daha`,
    back: "Başka dosya seç",
  },
};

export function MenuImportDialog({
  restaurantId,
  restaurantName,
  hasExistingMenu,
  open,
  onOpenChange,
}: {
  restaurantId: string;
  restaurantName: string;
  hasExistingMenu: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t, locale } = usePanelI18n();
  const copy = locale === "tr" ? COPY.tr : COPY.en;
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<ParsedMenu | null>(null);
  const [mode, setMode] = useState<ImportMode>(hasExistingMenu ? "append" : "replace");
  const [pending, startTransition] = useTransition();

  function formData() {
    const fd = new FormData();
    if (file) fd.append("file", file);
    else fd.append("text", text);
    return fd;
  }

  function reset() {
    setFile(null);
    setText("");
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function downloadTemplate() {
    const blob = new Blob([templateCsv()], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "menu-sablonu.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(aiPromptText(restaurantName));
      toast.success(copy.promptCopied);
    } catch {
      toast.error(copy.copyFailed);
    }
  }

  function check(nextFile: File | null = file) {
    startTransition(async () => {
      const fd = new FormData();
      if (nextFile) fd.append("file", nextFile);
      else fd.append("text", text);
      const res = await previewMenuImport(restaurantId, fd);
      if (!res.ok) {
        toast.error(t(res.error));
        return;
      }
      setPreview(res.menu);
    });
  }

  function runImport() {
    startTransition(async () => {
      const res = await importMenu(restaurantId, formData(), mode);
      if (!res.ok) {
        toast.error(t(res.error));
        return;
      }
      toast.success(copy.done(res.categories, res.items));
      onOpenChange(false);
      window.location.reload();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="size-5" />
            {copy.title}
          </DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>

        {!preview ? (
          <div className="flex flex-col gap-5">
            <section className="flex flex-col gap-3 rounded-xl border p-4">
              <h3 className="text-sm font-semibold">{copy.step1}</h3>
              <p className="text-sm text-muted-foreground">{copy.step1Body}</p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={downloadTemplate}>
                  <Download className="size-4" />
                  {copy.download}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={copyPrompt}>
                  <Sparkles className="size-4" />
                  {copy.copyPrompt}
                  <ClipboardCopy className="size-3.5 opacity-60" />
                </Button>
              </div>
            </section>

            <section className="flex flex-col gap-3 rounded-xl border p-4">
              <h3 className="text-sm font-semibold">{copy.step2}</h3>
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.csv,.tsv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                className="hidden"
                onChange={(event) => {
                  const next = event.target.files?.[0] ?? null;
                  setFile(next);
                  if (next) check(next);
                }}
              />
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => fileRef.current?.click()}
                className="justify-center"
              >
                {pending ? <Loader2 className="size-4 animate-spin" /> : <FileSpreadsheet className="size-4" />}
                {file ? file.name : copy.choose}
              </Button>
              <Textarea
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  setFile(null);
                }}
                placeholder={copy.orPaste}
                rows={4}
                className="font-mono text-xs"
              />
              {text.trim() && !file && (
                <Button type="button" size="sm" disabled={pending} onClick={() => check(null)}>
                  {copy.check}
                </Button>
              )}
            </section>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{copy.step3}</h3>
              <Button type="button" variant="ghost" size="sm" onClick={reset}>
                {copy.back}
              </Button>
            </div>
            <p className="flex items-center gap-2 text-sm font-medium">
              <Check className="size-4 text-emerald-600" />
              {copy.summary(preview.categories.length, preview.itemCount)}
            </p>

            {preview.issues.length > 0 && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
                <p className="mb-1 flex items-center gap-2 font-medium">
                  <AlertTriangle className="size-4" />
                  {copy.warnings}
                </p>
                <ul className="list-disc space-y-0.5 ps-5">
                  {preview.issues.slice(0, 12).map((issue) => (
                    <li key={`${issue.row}-${issue.message}`}>
                      #{issue.row}: {issue.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex max-h-72 flex-col gap-3 overflow-y-auto rounded-lg border p-3">
              {preview.categories.map((category) => (
                <div key={category.name}>
                  <p className="text-sm font-semibold">
                    {category.name}
                    {category.names.en ? (
                      <span className="font-normal text-muted-foreground"> · {category.names.en}</span>
                    ) : null}
                  </p>
                  <ul className="mt-1 divide-y text-sm">
                    {category.items.slice(0, 6).map((item) => (
                      <li key={item.row} className="flex justify-between gap-3 py-1">
                        <span className="min-w-0 truncate">
                          {item.name}
                          {item.description ? (
                            <span className="text-muted-foreground"> · {item.description}</span>
                          ) : null}
                        </span>
                        <span className="shrink-0 tabular-nums">{formatPrice(item.price)}</span>
                      </li>
                    ))}
                  </ul>
                  {category.items.length > 6 && (
                    <p className="text-xs text-muted-foreground">{copy.more(category.items.length - 6)}</p>
                  )}
                </div>
              ))}
            </div>

            {hasExistingMenu && (
              <fieldset className="grid gap-2 sm:grid-cols-2">
                {(["append", "replace"] as const).map((option) => (
                  <label
                    key={option}
                    className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3 text-sm ${
                      mode === option ? "border-primary ring-1 ring-primary" : ""
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <input
                        type="radio"
                        name="import-mode"
                        checked={mode === option}
                        onChange={() => setMode(option)}
                      />
                      {option === "append" ? copy.append : copy.replace}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {option === "append" ? copy.appendHint : copy.replaceHint}
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
          </div>
        )}

        {preview && (
          <DialogFooter>
            <Button
              type="button"
              disabled={pending || preview.itemCount === 0}
              variant={mode === "replace" && hasExistingMenu ? "destructive" : "default"}
              onClick={runImport}
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              {pending ? copy.importing : copy.import}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
