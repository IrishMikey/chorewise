-- Adds free-text notes and photo attachments to tasks and supplies, so each
-- item can open into its own detail card with context beyond the checklist row.

alter table tasks
  add column notes      text not null default '',
  add column photo_urls text[] not null default '{}';

alter table supplies
  add column notes      text not null default '',
  add column photo_urls text[] not null default '{}';

-- Public bucket: photo URLs are plain https links (no signing/refresh
-- logic needed). Paths are namespaced by household/item id and are not
-- guessable, which is an acceptable tradeoff for household chore photos.
insert into storage.buckets (id, name, public)
values ('item-photos', 'item-photos', true)
on conflict (id) do nothing;
