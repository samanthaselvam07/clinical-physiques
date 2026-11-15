# Writing a Journal post

1. Copy a starter file from `_templates/` into this folder:
   - `article.md` for a standard education article
   - `case-study.md` for a client story (uses a photo, stats and testimonial from `content/results.json`)
   - `guide.md` for a step-by-step how-to guide
2. Rename it. The file name becomes the web address: `why-consistency-fails.md` → `/blog/why-consistency-fails.html`.
3. Fill in the details between the `---` lines at the top and write the post underneath.
4. Leave `status: draft` while you are working on it. Change it to `status: published` when it should go live.

To preview drafts locally run `npm run build:drafts`. A normal `npm run build` (what the live site uses) only includes published posts, and the Journal page only goes live once at least one post is published.

## Formatting

- `## Heading` starts a section, `### Heading` a sub-section
- `**bold**`, `*italic*`, `[link text](../results.html)`
- Lines starting with `- ` make a bullet list, `1. ` a numbered list

Special boxes (start with `:::name`, end with `:::` on its own line):

| Block | What it does |
|---|---|
| `:::takeaways Key takeaways` | Summary box |
| `:::tip Coach's tip` | Highlighted advice |
| `:::mistake Common mistake` | Warning box |
| `:::checklist Before you start` | Tick list |
| `:::steps` | Each `###` heading inside becomes a numbered step |
| `:::pullquote` | Large quote in the text |

The words after the block name are its label, so `:::tip Din's shortcut` shows "Din's shortcut".

## Who publishes

Posts are written in the Journal Desk (https://claude.ai/artifact/1wwqxTEoSfLfP4m4nSSXSM). When a post is finished, press **Send for review** there; that marks it **Ready**. Sammi reviews every Ready post and is the only one who publishes to the live site. If she wants changes, the post goes back to Draft with her notes shown at the top of the post in the Desk.

The full review and publishing steps for Claude are in `AGENTS.md` under "Journal publishing".
