// Copies browser bundles that are loaded with a <script> tag (not through webpack)
// into public/vendor. Runs before `npm start` and `npm run build`; public/vendor is
// git-ignored, so the files always match the installed package versions.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const files = [
  // Used by public/pptx-viewer.html (PowerPoint preview in the documents page).
  ["node_modules/pptx-preview/dist/pptx-preview.umd.js", "public/vendor/pptx-preview.umd.js"],
];

for (const [from, to] of files) {
  const source = path.join(root, from);
  const target = path.join(root, to);
  if (!fs.existsSync(source)) {
    console.error(`copy-vendor: ${from} is missing - run npm install`);
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}
