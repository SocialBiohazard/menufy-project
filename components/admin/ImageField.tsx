"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useTransition,
} from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { discardUploadedImage, uploadImage } from "@/lib/actions/media";
import {
  ImagePreparationError,
  looksLikeImage,
  prepareImageForUpload,
} from "@/lib/client-image";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { usePanelI18n } from "@/components/shared/PanelI18nProvider";

export type ImageFieldHandle = {
  commitUpload: () => void;
};

export const ImageField = forwardRef<ImageFieldHandle, {
  value: string;
  onChange: (url: string) => void;
  slug: string;
  kind?: string;
  label?: string;
}>(function ImageField({
  value,
  onChange,
  slug,
  kind = "items",
  label = "Image",
}, ref) {
  const { t } = usePanelI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const sessionUploadRef = useRef<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputId = useId();

  useImperativeHandle(ref, () => ({
    commitUpload() {
      sessionUploadRef.current = null;
    },
  }), []);

  useEffect(() => {
    return () => {
      const uploaded = sessionUploadRef.current;
      if (uploaded) void discardUploadedImage(uploaded, slug);
    };
  }, [slug]);

  function onFile(original: File) {
    if (!looksLikeImage(original)) {
      toast.error(t("Use a PNG, JPEG, or WebP image"));
      return;
    }
    startTransition(async () => {
      let file: File;
      try {
        file = await prepareImageForUpload(original);
      } catch (error) {
        toast.error(
          t(
            error instanceof ImagePreparationError
              ? error.message
              : "The image could not be opened",
          ),
        );
        return;
      }
      const fd = new FormData();
      fd.append("file", file);
      fd.append("slug", slug);
      fd.append("kind", kind);
      let res: Awaited<ReturnType<typeof uploadImage>>;
      try {
        res = await uploadImage(fd);
      } catch {
        toast.error(t("Upload failed. Check your connection and try again"));
        return;
      }
      if (!res.ok) toast.error(t(res.error));
      else {
        const previousSessionUpload = sessionUploadRef.current;
        sessionUploadRef.current = res.url;
        if (previousSessionUpload) {
          void discardUploadedImage(previousSessionUpload, slug);
        }
        onChange(res.url);
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Label>{t(label)}</Label>
      <div className="flex items-center gap-3">
        <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="size-full object-cover" />
          ) : (
            <ImagePlus className="size-6 text-muted-foreground" />
          )}
          {pending && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/60">
              <Loader2 className="size-5 animate-spin" />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => inputRef.current?.click()}
          >
            {t(value ? "Replace" : "Upload")}
          </Button>
          {value && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-destructive"
              onClick={() => {
                const uploaded = sessionUploadRef.current;
                sessionUploadRef.current = null;
                if (uploaded) void discardUploadedImage(uploaded, slug);
                onChange("");
              }}
            >
              <X className="size-4" />
              {t("Remove")}
            </Button>
          )}
        </div>
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept="image/*,.heic,.heif"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
});
