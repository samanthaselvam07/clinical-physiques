# Project Agent Notes

## UI/UX Website Work

Before designing, building, reviewing, or improving website/UI work in this project, consult the local UI/UX Pro Max skill:

- `skills/ui-ux-pro-max-skill/.claude/skills/ui-ux-pro-max/SKILL.md`

Use it for layout, accessibility, responsive behavior, typography, color systems, interaction states, animation, visual polish, and pre-delivery UI checks.

## Journal publishing (Sammi or Din)

Journal posts (and resource PDFs, see below) are written in two **Journal Desk** artifacts:

- **Sammi's Desk**: https://claude.ai/artifact/1wwqxTEoSfLfP4m4nSSXSM
- **Din's Desk**: https://claude.ai/artifact/GJzrr72qxirj5X3zYjMK95

Read and update them with the Claude artifacts database tools (`db_query`, `db_get`, `db_write`). When reviewing, check both Desks and say which Desk each item came from; write review notes and status changes back to the Desk the item came from. Both databases have the same three collections (the only difference is how resource PDFs are stored, see "Resource PDFs"):

- `posts`: `title`, `description`, `type` (`article` | `case-study` | `guide`), `author` (`Sammi` | `Din`), `topic`, `date` (YYYY-MM-DD), `result` and `coach` (case studies only), `body` (Markdown with the `:::` blocks described in `content/posts/README.md`), `slug`, `status` (`draft` | `ready` | `published`), plus optional `reviewNote`, `reviewedAt`, `publishedAt`, `liveUrl`. `updatedAt` and timestamps are milliseconds since epoch.
- `ideas`: future post ideas. Leave them alone unless asked.
- `resources`: free PDF resources (see "Resource PDFs" below).

**Sammi or Din publishes.** Either of them can publish posts and resource PDFs, and either one's yes in the current conversation is enough. Writers set a post to `ready` in a Desk. Never commit, push or open a pull request for a Journal post unless Sammi or Din has said yes to publishing that post in the current conversation. A post being `ready` is a request for review, not permission to publish.

### Reviewing posts marked ready

1. `db_query` on `posts` where `status == "ready"`. If there are none, say so and stop.
2. For each post, check:
   - Front matter is complete: title, description, type, author, date, and `result` for case studies (it must match an `image` in `content/results.json`).
   - No template placeholder text is left (compare against `content/posts/_templates/`).
   - Every `:::` block uses a known name (takeaways, tip, mistake, checklist, steps, pullquote) and is closed with `:::`.
   - Spelling, grammar and Australian English. Suggest fixes, quoting the original line.
   - Claims that read as medical advice, guarantees of results, or anything about a named client that needs their permission (all case studies). Flag these for whoever is publishing; do not rewrite them.
   - Links work (internal links from a post start with `../`, e.g. `../results.html`).
3. Write each post to `content/posts/<slug>.md` with `status: draft`, run `npm run build:drafts` and check the page at `/blog/<slug>.html` in the preview.
4. Record the review on the Desk post: `db_write` `update` with `reviewedAt` (milliseconds since epoch) and `if_version`. Change nothing else. A post whose `reviewedAt` is later than its `updatedAt` has had no edits since its last review: list it as still waiting for a publish decision instead of reviewing it again.
5. Report to whoever is publishing (Sammi or Din): one short section per post with the issues found and suggested edits, then ask whether to publish, send back to the writer, or wait.

### When Sammi or Din says publish

1. Apply any edits they approved, to both the `.md` file and the Desk post (`db_write` `update` with `if_version`).
2. Set `status: published` in the `.md` file and run `npm run build`. Check that `public/blog/<slug>.html` exists and the Journal page lists it.
3. If this is the first published post, add Journal back to the top menu and footer on every page (`index.html`, `about.html`, `results.html`, `privacy.html`, `blog.html`) and add `blog.html` plus each post URL to `sitemap.xml`.
4. Commit and push to `main` (the live site deploys from `main` on Vercel). End the commit message with the co-author line.
5. Update the Desk post: `status: "published"`, `publishedAt` (milliseconds since epoch), `liveUrl: "https://clinicalphysiques.com/blog/<slug>.html"`, and remove `reviewNote`.

### When Sammi or Din sends a post back

Update the Desk post to `status: "draft"` and put their feedback in `reviewNote` (plain sentences the writer can act on). The Desk shows that note to the writer.

## Resource PDFs (Sammi or Din)

Free PDF resources are added in the **Resources** section of a Journal Desk. How the PDF is stored depends on the Desk:

- **Din's Desk**: the PDF is uploaded straight to the page and the resource stores `pdfId`, `pdfName` and `pdfSize` (no Drive link).
- **Sammi's Desk**: the PDF lives in Google Drive. The writer puts it in the shared "Clinical Physiques PDF Resources" Drive folder (https://drive.google.com/drive/folders/1GsWy5x09hFtI9_S9h0k9YvhAGRyen5e5, owned by Sammi's work account) and pastes the file's Drive link into the Desk. (The Desk doesn't take uploads, because Claude blocks PDF uploads from people outside Sammi's Claude organisation, and Din is outside it.) They appear on `resources.html`: a visitor picks one, enters their name and email, and gets the download link on the page and by email (`api/resource.js`). The PDFs sit at public URLs, so treat the email step as a soft gate, not protection.

The `resources` collection: `title`, `description`, `kind` (`Guide` | `Checklist` | `Worksheet` | `Workbook` | `Cheat sheet`), `author` (`Sammi` | `Din`), `pages`, `points` (one per line), `slug`, `status` (`draft` | `ready` | `published`), plus optional `reviewNote`, `reviewedAt`, `publishedAt`, `liveUrl`. For the PDF, Sammi's Desk stores `driveUrl` (the Google Drive link) and `driveId` (the Drive file id taken from that link); Din's Desk stores `pdfId` (the uploaded file's id), `pdfName` and `pdfSize` (bytes).

The same rule applies as for posts: **Sammi or Din publishes** (either one's yes in the current conversation is enough), and a `ready` resource is a request for review, not permission to publish. Never commit or push a resource or its PDF unless Sammi or Din has said yes to publishing that resource in the current conversation.

### Reviewing resources marked ready

1. `db_query` on `resources` where `status == "ready"`. Skip any whose `reviewedAt` is later than `updatedAt` and list them as still waiting for a publish decision.
2. Get the PDF:
   - **Din's Desk** (`pdfId`): read the uploaded file from Din's Desk with the artifacts tools, using `pdfId` as its id (check `pdfName` ends in `.pdf`, the size matches `pdfSize`, and the decoded file starts with `%PDF`). If your tools can't read the file (for example because the session isn't Din's), say so and ask Din to run the review or publish from his own Claude session, or to send the PDF another way. Don't guess at the content.
   - **Sammi's Desk** (`driveId`): download it with the Google Drive connector's `download_file_content` (`fileId` = `driveId`; it returns base64, so decode it and check the file starts with `%PDF`). Use `get_file_metadata` first to confirm it is `application/pdf`. If it is a Google Doc or Drive refuses access, report it and ask whoever is publishing to get the writer to fix the link or the sharing. Don't use `read_file_content` to review a PDF: it stops at 80 pages.
3. Read the whole PDF and check:
   - Spelling, grammar and Australian English. Quote the original line and suggest the fix.
   - Claims that read as medical advice or guarantee results, and any named client details. Flag these for whoever is publishing; don't rewrite them.
   - Links inside the PDF work. Clinical Physiques branding and contact details are correct.
   - Title, description and "What's inside" points match what the PDF actually contains, and the page count is right.
4. Save the PDF to `assets/resources/<slug>.pdf`. Add or update its entry in `content/resources.json` with `status: "ready"`, `points` as a list, and `author`. Run `npm run build:drafts` and check `/resources.html` in the preview, including the card's "Get the free PDF" button selecting it in the form.
5. Record the review on the Desk resource: `db_write` `update` with `reviewedAt` (milliseconds since epoch) and `if_version`. Change nothing else.
6. Report to whoever is publishing (Sammi or Din) with the issues found, then ask whether to publish, send back to the writer, or wait.

### When Sammi or Din says publish a resource

1. Apply any edits they approved to `content/resources.json` and the Desk resource. If the PDF itself needs changes, it goes back to the writer: don't edit PDFs yourself. If the PDF changed after your review (a new Drive version, or a different `pdfId`/`pdfSize` in Din's Desk), get it again and re-check it before publishing.
2. Set `status: "published"` in `content/resources.json` and run `npm run build`. Check that `public/resources.html` and `public/assets/resources/<slug>.pdf` exist, and that `api/_resources.js` lists the slug.
3. If this is the first published resource:
   - Add `<li><a href="resources.html">Resources</a></li>` to the top menu after About, and `<li><a href="resources.html">Free resources</a></li>` to the footer's Coaching column, on every page (`index.html`, `about.html`, `results.html`, `privacy.html`, and `blog.html` if it is live).
   - Add `resources.html` to `sitemap.xml`.
   - Ask whoever is publishing whether the privacy policy wording about the resource list needs updating now that downloads exist.
4. Commit only published PDFs. Never commit a draft's PDF from `assets/resources/`. Commit and push to `main`, ending the commit message with the co-author line.
5. Update the Desk resource: `status: "published"`, `publishedAt`, `liveUrl: "https://clinicalphysiques.com/resources.html"`, and remove `reviewNote`.

### When Sammi or Din sends a resource back

Update the Desk resource to `status: "draft"` and put their feedback in `reviewNote` (plain sentences the writer can act on).
