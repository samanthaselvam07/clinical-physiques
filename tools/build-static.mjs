import { cpSync, copyFileSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const publicDir = join(root, "public");

rmSync(publicDir, { recursive: true, force: true });
mkdirSync(publicDir, { recursive: true });

// resources.html is a draft and is left out until its content is ready.
// blog.html and blog/ are only included once tools/render-posts.mjs has built at least one post.
for (const file of [
  "index.html",
  "about.html",
  "privacy.html",
  "results.html",
  "styles.css",
  "scripts.js",
  "robots.txt",
  "sitemap.xml",
]) {
  copyFileSync(join(root, file), join(publicDir, file));
}

cpSync(join(root, "assets"), join(publicDir, "assets"), { recursive: true });

if (existsSync(join(root, "blog"))) {
  copyFileSync(join(root, "blog.html"), join(publicDir, "blog.html"));
  cpSync(join(root, "blog"), join(publicDir, "blog"), { recursive: true });
}
