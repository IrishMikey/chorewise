"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { CameraIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon, Loader2Icon, Trash2Icon, XIcon } from "lucide-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Chip, type ChipVariant } from "@/components/ui/chip";
import { Textarea } from "@/components/ui/textarea";

export type DetailItem = {
  id: string;
  title: string;
  categoryLabel: string;
  categoryVariant: ChipVariant;
  notes: string;
  photoUrls: string[];
  historyLine?: string;
  completed: boolean;
  doneLabel: string;
  undoLabel: string;
};

const SWIPE_THRESHOLD = 60;

export function ItemDetailSheet({
  items,
  index,
  onIndexChange,
  onClose,
  onToggleComplete,
  onSaveNotes,
  onUploadPhoto,
  onDeletePhoto,
}: {
  items: DetailItem[];
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  onToggleComplete?: (id: string) => void;
  onSaveNotes: (id: string, notes: string) => Promise<void>;
  onUploadPhoto: (id: string, file: File) => Promise<void>;
  onDeletePhoto: (id: string, url: string) => Promise<void>;
}) {
  const item = index !== null ? (items[index] ?? null) : null;

  const [notes, setNotes] = useState(item?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  // Reset the draft when the sheet moves to a different item (or its notes
  // change under us, e.g. realtime sync) — set during render, matching the
  // "adjust state" pattern used elsewhere, not inside an effect.
  const itemKey = item ? `${item.id}:${item.notes}` : null;
  const [lastItemKey, setLastItemKey] = useState(itemKey);
  if (itemKey !== lastItemKey) {
    setLastItemKey(itemKey);
    setNotes(item?.notes ?? "");
  }

  // Reset the carousel to the first slide on a new item; clamp (don't reset)
  // when the photo count changes for the same item, e.g. after a delete.
  const photoKey = item ? `${item.id}:${item.photoUrls.length}` : null;
  const [lastPhotoKey, setLastPhotoKey] = useState(photoKey);
  if (photoKey !== lastPhotoKey) {
    const wasSameItem = item ? lastPhotoKey?.startsWith(`${item.id}:`) : false;
    const nextSlide = wasSameItem && item ? Math.min(activeSlide, item.photoUrls.length) : 0;
    setLastPhotoKey(photoKey);
    setActiveSlide(nextSlide);
  }

  const totalSlides = item ? item.photoUrls.length + 1 : 0;
  const isAddPhotoSlide = item ? activeSlide === item.photoUrls.length : false;

  function goTo(next: number) {
    if (next < 0 || next >= items.length) return;
    onIndexChange(next);
  }

  function scrollToSlide(next: number) {
    const el = carouselRef.current;
    if (!el || next < 0 || next >= totalSlides) return;
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    setActiveSlide(next);
  }

  function handleCarouselScroll(e: React.UIEvent<HTMLDivElement>) {
    const el = e.currentTarget;
    if (el.clientWidth === 0) return;
    setActiveSlide(Math.round(el.scrollLeft / el.clientWidth));
  }

  function handleTouchStart(e: React.TouchEvent) {
    const target = e.target as HTMLElement;
    touchStart.current = target.closest("textarea, button, input, a, [data-swipe-ignore]")
      ? null
      : { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (!touchStart.current || index === null) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
    goTo(dx < 0 ? index + 1 : index - 1);
  }

  async function handleSaveNotes() {
    if (!item || notes === item.notes) return;
    setSaving(true);
    try {
      await onSaveNotes(item.id, notes);
    } catch {
      toast.error("Failed to save note");
    } finally {
      setSaving(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !item) return;
    setUploading(true);
    try {
      await onUploadPhoto(item.id, file);
    } catch {
      toast.error("Failed to upload photo");
    } finally {
      setUploading(false);
    }
  }

  return (
    <Sheet open={item !== null} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="flex flex-col gap-0 overflow-hidden p-0 data-[side=bottom]:h-[88svh]"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {item && index !== null && (
          <>
            {/* Photo carousel — full-bleed, fixed height, native scroll-snap so it
                doesn't fight the item-to-item swipe handler above. */}
            <div className="relative h-[260px] w-full shrink-0 bg-muted" data-swipe-ignore>
              <div
                ref={carouselRef}
                onScroll={handleCarouselScroll}
                className="flex h-full w-full snap-x snap-mandatory overflow-x-auto scroll-smooth"
              >
                {item.photoUrls.map((url) => (
                  <div key={url} className="h-full w-full shrink-0 snap-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" className="size-full object-cover" />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex h-full w-full shrink-0 snap-center flex-col items-center justify-center gap-2 border-2 border-dashed border-border text-muted-foreground"
                >
                  {uploading ? <Loader2Icon className="size-6 animate-spin" /> : <CameraIcon className="size-6" />}
                  <span className="text-xs">Add photo</span>
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileChange}
              />

              <Button
                variant="ghost"
                size="icon-sm"
                className="absolute top-3 right-3 bg-black/40 text-white hover:bg-black/60"
                onClick={onClose}
              >
                <XIcon />
                <span className="sr-only">Close</span>
              </Button>
              {!isAddPhotoSlide && item.photoUrls.length > 0 && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="absolute top-3 left-3 bg-black/40 text-white hover:bg-black/60"
                  onClick={() => onDeletePhoto(item.id, item.photoUrls[activeSlide])}
                >
                  <Trash2Icon />
                  <span className="sr-only">Delete photo</span>
                </Button>
              )}
              {totalSlides > 1 && (
                <>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="absolute top-1/2 left-2 -translate-y-1/2 bg-black/40 text-white hover:bg-black/60"
                    disabled={activeSlide === 0}
                    onClick={() => scrollToSlide(activeSlide - 1)}
                  >
                    <ChevronLeftIcon />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="absolute top-1/2 right-2 -translate-y-1/2 bg-black/40 text-white hover:bg-black/60"
                    disabled={activeSlide === totalSlides - 1}
                    onClick={() => scrollToSlide(activeSlide + 1)}
                  >
                    <ChevronRightIcon />
                  </Button>
                </>
              )}
            </div>

            {/* Content — rounds up over the carousel, own scroll region. */}
            <div className="-mt-4 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-t-[24px] bg-popover px-4 pt-3 pb-4">
              <div className="mx-auto h-1 w-10 shrink-0 rounded-full bg-border" aria-hidden />

              <div className="flex items-center justify-between">
                <Button variant="ghost" size="icon-xs" disabled={index === 0} onClick={() => goTo(index - 1)}>
                  <ChevronLeftIcon />
                </Button>
                <span className="text-xs text-muted-foreground">
                  {index + 1} of {items.length}
                </span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={index === items.length - 1}
                  onClick={() => goTo(index + 1)}
                >
                  <ChevronRightIcon />
                </Button>
              </div>

              <Chip variant={item.categoryVariant}>{item.categoryLabel}</Chip>
              <h2 className="font-heading text-base font-medium text-foreground">{item.title}</h2>

              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onBlur={handleSaveNotes}
                placeholder="Add a note…"
                rows={4}
              />
              {saving && <span className="text-xs text-muted-foreground">Saving…</span>}

              {item.historyLine && (
                <>
                  <div className="border-t" />
                  <p className="text-xs text-muted-foreground">{item.historyLine}</p>
                </>
              )}
            </div>

            {/* Sticky CTA — pinned to the sheet's own bottom edge. */}
            <div className="shrink-0 border-t bg-popover p-4">
              <Button className="w-full" onClick={() => onToggleComplete?.(item.id)}>
                <CheckIcon />
                {item.completed ? item.undoLabel : item.doneLabel}
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
