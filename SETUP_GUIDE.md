# A Christmas Wonderland — GitHub Pages & Private Admin Setup Guide

## Project Structure

The visitor-facing website uses **three main vanilla source files**:

- `index.html` — Structure and all 15 holiday sections
- `style.css` — 3D Christmas village, gift box, envelope, polaroids, lighting, and responsive design
- `script.js` — Interactions, **Star Ng Pasko** audio sync, galleries, lightbox, snowfall, and New Year 2027 fireworks

Supporting files:

- `content.json` — All editable text, captions, photo/video paths, and music metadata
- `config.json` — Optional public Supabase settings for live `/admin` publishing
- `admin/index.html` — Private content management dashboard (`/admin`)
- `public/assets/` — Uploaded photographs, appreciation video, poster image, and extracted **Star Ng Pasko** MP3
- `.github/workflows/pages.yml` — Automated GitHub Pages deployment

## Music Behavior

- **Star Ng Pasko** (`assets/audio/star-ng-pasko.mp3`) stays paused on load and automatically begins playing when the visitor **opens the Appreciation Letter** in *"A Little Thank You"*.
- Playing any video in *"Little Moments Worth Remembering"* automatically **pauses** the background music and resumes it automatically when the video pauses, finishes, or when the visitor clicks **Continue Reading**.

## Publishing to GitHub Pages

1. Push this repository to GitHub with `main` as the default branch.
2. Open **Settings → Pages** and select **GitHub Actions** as the source.
3. Every push to `main` runs `.github/workflows/pages.yml` and publishes `index.html`, `style.css`, `script.js`, `content.json`, `config.json`, `admin/`, and `assets/` directly.

## Connecting `/admin` to Supabase (Permanent Auth, Uploads & Saving)

GitHub Pages is static hosting, so private login and permanent uploads require a backend such as Supabase:

1. Create a free project at [supabase.com](https://supabase.com).
2. In **Authentication → Users**, create your private admin email and password (disable public signups in Auth settings).
3. In **Storage**, create a **public** bucket named `wonderland-media`.
4. In **SQL Editor**, run:

```sql
create table public.wonderland_content (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.wonderland_content enable row level security;

-- Public read for the visitor website
create policy "Allow public read"
  on public.wonderland_content for select
  using (true);

-- Only authenticated admin users can insert/update
create policy "Allow authenticated write"
  on public.wonderland_content for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Storage policies for wonderland-media
create policy "Public read media"
  on storage.objects for select
  using (bucket_id = 'wonderland-media');

create policy "Authenticated upload media"
  on storage.objects for insert
  with check (bucket_id = 'wonderland-media' and auth.role() = 'authenticated');

create policy "Authenticated delete media"
  on storage.objects for delete
  using (bucket_id = 'wonderland-media' and auth.role() = 'authenticated');
```

5. Copy your **Project URL** and **Anon (public) Key** into `config.json` (never put the `service_role` secret key in frontend code!).
6. Push to GitHub Pages and visit `https://<your-site>/admin` to sign in, upload photos/videos/music, reorder images, edit every message, preview, and publish live.
