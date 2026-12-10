// Shared config for `web-ext lint`, `web-ext build`, `web-ext run` and `web-ext sign`.
// Everything listed here stays out of the packaged .zip/.xpi — the shipped
// add-on is just the manifest, the scripts/pages it references and icons/.
module.exports = {
  ignoreFiles: [
    // Bare names drop the directory entry itself, `/**` drops its contents.
    "node_modules",
    "node_modules/**",
    "test",
    "test/**",
    ".claude",
    ".claude/**",
    "web-ext-artifacts",
    "web-ext-artifacts/**",
    "package.json",
    "package-lock.json",
    "web-ext-config.cjs",
    "README.md",
    "CHANGELOG.md",
    ".amo-upload-uuid",
    "LICENSE",
    "icon.svg", // source for icons/*.png, not referenced by the manifest
    ".DS_Store",
    ".env", // AMO API-Schlüssel, darf nie ins Paket
    ".env.example",
    ".gitignore",
  ],
  build: {
    overwriteDest: true,
  },
};
