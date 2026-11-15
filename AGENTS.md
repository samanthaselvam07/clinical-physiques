# Project Agent Notes

## UI/UX Website Work

Before designing, building, reviewing, or improving website/UI work in this project, consult the local UI/UX Pro Max skill:

- `skills/ui-ux-pro-max-skill/.claude/skills/ui-ux-pro-max/SKILL.md`

Use it for layout, accessibility, responsive behavior, typography, color systems, interaction states, animation, visual polish, and pre-delivery UI checks.

## Journal publishing (Sammi only)

Journal posts are written in the **Journal Desk** artifact: https://claude.ai/artifact/1wwqxTEoSfLfP4m4nSSXSM
Read and update it with the `ArtifactData` tool. Its database has two collections:

- `posts`: `title`, `description`, `type` (`article` | `case-study` | `guide`), `author` (`Sammi` | `Din`), `topic`, `date` (YYYY-MM-DD), `result` and `coach` (case studies only), `body` (Markdown with the `:::` blocks described in `content/posts/README.md`), `slug`, `status` (`draft` | `ready` | `published`), plus optional `reviewNote`, `reviewedAt`, `publishedAt`, `liveUrl`. `updatedAt` and timestamps are milliseconds since epoch.
- `ideas`: future post ideas. Leave them alone unless asked.

**Only Sammi publishes.** Din (and anyone else) writes in the Desk and sets a post to `ready`. Never commit, push or open a pull request for a Journal post unless Sammi has said yes to publishing that post in the current conversation. A post being `ready` is a request for review, not permission to publish.

### Reviewing posts marked ready

1. `ArtifactData` `query` on `posts` where `status == "ready"`. If there are none, say so and stop.
2. For each post, check:
   - Front matter is complete: title, description, type, author, date, and `result` for case studies (it must match an `image` in `content/results.json`).
   - No template placeholder text is left (compare against `content/posts/_templates/`).
   - Every `:::` block uses a known name (takeaways, tip, mistake, checklist, steps, pullquote) and is closed with `:::`.
   - Spelling, grammar and Australian English. Suggest fixes, quoting the original line.
   - Claims that read as medical advice, guarantees of results, or anything about a named client that needs their permission (all case studies). Flag these for Sammi; do not rewrite them.
   - Links work (internal links from a post start with `../`, e.g. `../results.html`).
3. Write each post to `content/posts/<slug>.md` with `status: draft`, run `npm run build:drafts` and check the page at `/blog/<slug>.html` in the preview.
4. Record the review on the Desk post: `ArtifactData` `update` with `reviewedAt` (milliseconds since epoch) and `if_version`. Change nothing else. A post whose `reviewedAt` is later than its `updatedAt` has had no edits since its last review: list it as still waiting for Sammi's decision instead of reviewing it again.
5. Report to Sammi: one short section per post with the issues found and suggested edits, then ask whether to publish, send back to the writer, or wait.

### When Sammi says publish

1. Apply any edits Sammi approved, to both the `.md` file and the Desk post (`ArtifactData` `update` with `if_version`).
2. Set `status: published` in the `.md` file and run `npm run build`. Check that `public/blog/<slug>.html` exists and the Journal page lists it.
3. If this is the first published post, add Journal back to the top menu and footer on every page (`index.html`, `about.html`, `results.html`, `privacy.html`, `blog.html`) and add `blog.html` plus each post URL to `sitemap.xml`.
4. Commit and push to `main` (the live site deploys from `main` on Vercel). End the commit message with the co-author line.
5. Update the Desk post: `status: "published"`, `publishedAt` (milliseconds since epoch), `liveUrl: "https://clinicalphysiques.com/blog/<slug>.html"`, and remove `reviewNote`.

### When Sammi sends a post back

Update the Desk post to `status: "draft"` and put her feedback in `reviewNote` (plain sentences the writer can act on). The Desk shows that note to the writer.
