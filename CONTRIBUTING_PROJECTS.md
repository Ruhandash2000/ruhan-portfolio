# Adding & Publishing Portfolio Projects

Projects are managed declaratively through `content/projects.json` and `content/media/<slug>/` without editing any React components.

## 5 Steps to Add a Project

1. **Compress the video** (H.264, `yuv420p`, `faststart`, no audio track, under 20 MiB):
   ```bash
   ffmpeg -i input.mov -an -vf "scale='min(1280,iw)':-2,fps=30" -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -movflags +faststart demo.mp4
   ```

2. **Extract the poster**:
   ```bash
   ffmpeg -ss 2 -i demo.mp4 -frames:v 1 -q:v 2 poster.jpg
   ```

3. **Drop files in the folders**:
   - Video: `public/videos/<slug>/demo.mp4`
   - Poster & optional images: `content/media/<slug>/poster.jpg` (plus optional `cover.jpg` and `screenshot-01.jpg`, `screenshot-02.jpg`, ...)

4. **Add one entry to `content/projects.json`**:
   ```json
   {
     "slug": "my-project",
     "order": 3,
     "type": "SOLO PROJECT · 2026",
     "title": "My Project",
     "description": "Short description of what it does.",
     "stack": ["React 19", "Python"],
     "repo": "https://github.com/Ruhandash2000/my-project",
     "video": true,
     "alt": "My Project animated walkthrough"
   }
   ```

5. **Run `npm run build` and push**:
   ```bash
   npm run build
   git add content/ public/videos/ src/data/generatedProjects.js worker/asset-sizes.js
   git commit -m "feat: add my-project"
   git push
   ```

## Publishing a Repo with the `portfolio` Topic

To auto-sync a public GitHub repository under `https://github.com/Ruhandash2000/` without editing `content/projects.json`:
1. Open the repository on GitHub and add the **`portfolio`** topic.
2. Wait for the scheduled 3-day sync or trigger **Sync, Verify & Deploy** manually via `workflow_dispatch`.
3. Entries explicitly listed in `content/projects.json` always take priority over auto-synced repos.

## Rolling Back a Deployment

- **Automatic rollback:** The `deploy` job in `.github/workflows/deploy.yml` automatically runs `npx wrangler rollback` if post-deploy header or byte-range checks fail on `https://ruhan-portfolio.sp2khb.workers.dev`.
- **Manual rollback:**
  ```bash
  npx wrangler versions list
  npx wrangler rollback <PREVIOUS_VERSION_ID> --yes
  ```
