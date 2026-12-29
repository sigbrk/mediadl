# mediadl

MediaDL adds a download button to X posts in Firefox. It saves original images and the highest-bitrate direct MP4 variant X includes in the page response. Animated GIFs on X are usually served as MP4. Stream-only videos are unsupported.

## Build for Firefox

With Python 3, Node.js 24+ and Corepack or Yarn 4.9.1 installed, run this from the repository root.

```sh
python3 tools/package-preview.py
```

The script installs the locked dependencies, builds the Firefox extension, runs the privacy and bundle checks, and verifies the archive. It prints the full path to **`~/Downloads/mediadl.zip`**. Rebuilding replaces the previous copy only after verification succeeds.

For **`~/Downloads/mediadl.xpi`**, run `python3 tools/package-preview.py --xpi`. You can also pass a directory or a specific filename, for example `python3 tools/package-preview.py ~/Downloads/my-build.xpi`. Both formats are unsigned.

## Use in Firefox

1. Open `about:debugging#/runtime/this-firefox` and select **Load Temporary Add-on**.
2. Choose the ZIP or XPI from Downloads. Firefox removes a temporary installation on restart.
3. Allow access to X if Firefox asks. Reload any X tabs that were open before installation.
4. Click the download icon next to the share button. Files go to the `mediadl` folder in Downloads by default. Change filenames or enable the keyboard shortcut in the extension settings.

If a post is missing from the session cache, reopen the post and retry. MediaDL has no fallback API client. Changes to X's page layout or response format can also break detection.

## Manual build and development checks

Use Node.js 24 and Yarn 4.9.1, as pinned in `package.json`. Run these commands in the repository root.

```sh
corepack enable
python3 -m unittest discover -s checks
yarn install --immutable --mode=skip-build
yarn build:tools
yarn typecheck
yarn jest --ci --maxWorkers=3
yarn build:firefox:all
yarn web-ext lint -s build/firefox --ignore-files '*.map'
```

The production build writes the unpacked extension to `build/firefox/` and the unsigned ZIP to `dist/`. No service keys or environment file are needed. The build checks the manifest, extension CSP and compiled files for known reporting and dynamic-code patterns. See [the checks](checks/privacy.mjs) and [privacy policy](PRIVACY_POLICY.md).

## Origin and license

This Firefox fork is based on [Elton Chou's TwitterMediaHarvest at e67ee78](https://github.com/EltonChou/TwitterMediaHarvest/tree/e67ee78240c550669fcfa94fd97281d850c2e0a3). It uses a separate add-on ID and retains the [Mozilla Public License 2.0](LICENSE). Upstream release notes describe the original extension.
