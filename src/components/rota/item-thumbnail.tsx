export function ItemThumbnail({ url }: { url?: string }) {
  if (!url) return null;

  return (
    <div className="size-11 shrink-0 overflow-hidden rounded-[12px] bg-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="size-full object-cover" />
    </div>
  );
}
