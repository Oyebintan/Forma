# Forma Studio

Type a prompt and click **Generate illustration**. Forma uses a free cloud GPU to create an original image, then converts it into editable SVG paths in your browser. You can also trace your own images and build scenes from the local library.

![Forma Studio with Creative flow](docs/studio.png)

[Open the sample SVG](docs/coastal-sunset.svg)

## Windows quick start

Install [Node.js 24 LTS](https://nodejs.org/), extract the project and double-click **Start-Forma.cmd**. Allow time for the first download and production build. Keep the window open and visit [127.0.0.1:3000](http://127.0.0.1:3000). The launcher checks for a free port, installs packages on first start or after dependency changes, refreshes the build when inputs change and opens your browser. For an existing clone in your user folder, stop the server and run these commands in a normal PowerShell window.

```powershell
cd "$HOME\Forma"
git pull --ff-only
if ($LASTEXITCODE -eq 0) { .\Start-Forma.cmd }
```

Local generation, editing and tracing work without the Codex CLI. The Windows launcher requires Node 24 or later with npm. On a first installation, allow time for a download and build. No local GPU or Python installation is required.

## Run locally

Install Node.js 24 with npm. Then run the following commands.

```sh
git clone https://github.com/Oyebintan/Forma.git
cd Forma
npm ci
npm run dev
```

If you downloaded the ZIP, open its project directory and run just the last two commands. Open [localhost:3000](http://localhost:3000) and keep the Next.js server running.

## Generate directly with Free GPU

1. Leave **Free GPU** selected below the prompt. Describe your subject, setting and composition. Try “A rooftop plant seller in Lagos with a coral headwrap, watering a row of lush plants as a yellow minibus passes below.”
2. Pick a style and aspect ratio. **Color palette → Edit** accepts a color picker, hex codes or a pasted list. The model interprets colors loosely. For an exact vector palette, open **Free GPU** and check **Limit the GPU vector to my six colors**. This can change skin tones or simplify shading. Use **Reproducible seed** in the same menu to reuse a seed.
3. Click **Generate illustration** or press Ctrl or Cmd + Enter. [Z-Image Turbo on Hugging Face ZeroGPU](https://huggingface.co/spaces/Tongyi-MAI/Z-Image-Turbo) generates the image. The browser displays it and runs VTracer in a worker to group editable paths by color. No model download, API key, notebook or manual transfer is needed.
4. Compare **Original** with **Vector**. The trace simplifies fine details and gradients. Use **Layers** to recolor the vector or **Edit paths** to reshape it. **Export → Download original AI image** saves the full image. The SVG, PDF and raster formats in Export render the edited vector. If conversion fails, use **Download untraced image** to save the original.

![Editable vector traced from a custom Lagos scene in Forma](docs/free-gpu.png)

**Privacy and availability** — On Generate, your browser sends your prompt, style guidance, color descriptions where applicable, resolution and seed directly to the public Space. Avoid sensitive information. The Hugging Face request omits cookies and API keys. The Space receives your IP address and may store generated files. Review the [model card](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo) before commercial use. Forma caches up to four recent AI originals in this browser's IndexedDB when storage is available. Download important files before clearing site data.

**High detail** requests 1536 × 1536 for a square, 1728 × 1296 for landscape or 2048 × 1152 for widescreen, with portrait equivalents. It uses 10 steps, preserves full resolution during tracing, and allows up to 64 colors. It can take more GPU time. Standard uses 8 steps and up to 48 colors. The six-color option overrides the trace palette.

**Auto backup** is enabled by default. A rate limit, explicit quota error or temporary capacity failure at Hugging Face triggers a new submission to [AI Horde](https://aihorde.net/) with the same brief, style, palette guidance and seed. The anonymous backup uses community GPUs, eight steps at up to 1024 pixels on the long edge, and Z-Image Turbo. **Volunteer workers receive the brief. Anonymous images may be shared with a public dataset.** Turn off Auto backup before generating confidential work. Keep the optional Cloudflare token empty to use only Hugging Face. For sensitive material, use Local on your own installation. Changes to High detail and Auto backup persist in the current browser.

Horde queue times can exceed 30 minutes. Keep the page open. The editor displays an estimate when available and waits up to one hour for a backup. Cancel asks AI Horde to remove the job. A rejection, ambiguous failure, or manual cancellation does not trigger another submission. The editor does not pool accounts or rotate credentials.

**Optional Cloudflare backup** can run FLUX Schnell before AI Horde. It requires a server administrator with a [Workers Free account](https://developers.cloudflare.com/workers-ai/platform/pricing/). Only use an account with a hard free allowance. Forma cannot verify your billing plan. Set `CF_FREE_ACCOUNT_ID`, `CF_AI_TOKEN` with Workers AI access and a long random `FORMA_ACCESS_TOKEN` in the server's private `.env.local`, then restart. In **Free GPU → Optional Cloudflare Workers Free**, enter only the Forma access token. It stays in memory until cleared or reloaded. A configured backup sends the brief through your Forma server. This is disabled without credentials. No Cloudflare account is required for AI Horde.

Free anonymous GPU capacity is shared. Queues, quota limits, service changes and outages can interrupt generation. After three minutes Forma stops waiting on the initial Hugging Face request. Cancel also stops waiting, though a submitted job can still run. Errors leave your previous artwork intact. Retry later or select **Local** for built-in assets. Forma remembers your choice between these two engines. Recraft is never used for automatic fallback.

## Optional Colab and Kaggle workflow

[Open the SDXL notebook in Colab](https://colab.research.google.com/github/Oyebintan/Forma/blob/main/public/Forma-Cloud.ipynb) · [View the notebook source](public/Forma-Cloud.ipynb)

1. In Forma, enter a subject, setting and composition in the prompt field. Choose a style, six colors and an aspect ratio. Open the engine menu under the prompt and choose **Colab AI**. Keep the most important details near the beginning of the prompt because the model has a limited text context.
2. Choose 1–4 variations and optionally a seed or elements to exclude. Keep the palette checkbox on for matching inks. Turn it off for 12 sampled colors, useful for portraits and shaded artwork. Click **Download preset notebook**. This prepares a file on your device with your brief inside.
3. In [Colab](https://colab.research.google.com/), choose **File → Upload notebook**. Select an available free GPU under **Runtime → Change runtime type**, then **Runtime → Run all**. The first run downloads several GB of model weights to the cloud machine. The notebook uses [SDXL Base 1.0](https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0) and VTracer. Review the model license for your use.
4. Drop the returned **Forma.zip** onto the editor or choose **Colab AI → Open Colab ZIP or SVG**. For multiple variations choose one to edit. Compare **Original** and **Vector**. Hide Background in Layers for transparency. Each ink is a separate path group. Tracing can simplify details. The ZIP contains original and reduced PNGs and layered SVGs. Keep it as a backup.
5. To reuse a session, choose **Reuse an existing session → Copy brief**, enable `use_forma` in step 3 of the notebook, run the cell and paste the brief into the input prompt. Rerun step 4. To type directly into the notebook, turn off both `use_forma` and `use_embedded`.

**If Colab has no GPU**, import the same notebook into [Kaggle](https://www.kaggle.com/code). Select an available GPU and enable Internet for downloading the model. Run the notebook and download Forma.zip from its working directory. Account verification and quota limits may apply on either platform. Only use runtimes you trust. Keep personalized notebooks and ZIPs private because they can contain prompts and palettes. The notebook has no automatic paid fallback. Both services require manual sign-in and a file transfer. The editor does not run a public tunnel or launch remote jobs behind the scenes.

## Use the Local library

1. Select **Local** under the prompt. Try “a robot under the stars”, “a dragon flying over a forest”, or “a bicycle beside a coffee cup”. The line below the prompt previews the recognized subjects as you type.
2. Select a style and aspect ratio. Open **Color palette → Edit** to pick colors, enter hex codes, or paste up to six codes separated by commas or spaces. Click **Import** for pasted codes, then **Use palette**.
3. Click **Generate** or press Ctrl or Cmd + Enter. Generate again for a variation. To repeat a composition, open **Local → Reproducible seed**. Try “a fox above a robot” or “a cat, a balloon and a bicycle”.
4. Use **Layers** for visibility and artwork recoloring. Choose **Edit paths** in the bottom toolbar to reshape individual objects, then **Export**.

Local matches English keywords to hand-drawn scenes and up to three objects from the Microsoft Fluent Emoji Flat library. It uses templates and can miss actions, positions, adjectives, unsupported objects or complex descriptions. Prompts go to the app’s Next.js server. The preview matches text in the browser.

## Build a matching set

Open **Collection** to try Creative flow, Digital payments, Insights, Inbox, Security and Online store. Apply your own palette or choose original colors. Select a scene to edit or download all six SVGs in one ZIP with optional transparent backgrounds. The **4** button beside Generate previews four local variations. In **Layers**, adjust position, scale, rotation and stacking order.

![Six matching illustrations](docs/collection.png)

Switch to **City stories** for the Lagos express, a flower cyclist, a camera, a latte, a turntable and a monstera. Choose Original colors for the collection palette.

![City stories artwork](docs/city.png)

## Projects and design tools

- **Projects** or Ctrl / Cmd + S opens a shelf of named snapshots. Save a copy to retain the current artwork, including hidden layers, independently of the last 24 history versions. Use Blank canvas to start a design at the chosen aspect ratio. Browser storage is specific to the browser and site address.
- Drop a single SVG or choose **Projects → Open SVG**. Forma preserves standard geometry, common gradients, transformations and named Forma groups. It skips scripts, remote references, embedded images, symbols, text and CSS. Convert type to curves first. Maximums are 18 MB and 50,000 elements. Import one file at a time. For a notebook ZIP over 40 MB, extract SVGs first.
- **Insert** adds a shape or Latin text. Lettering is converted to editable outlines at insertion time. Choose the text and font before inserting. **Layers** lets you rename, position, rotate, resize, flip, fade, copy, reorder, delete or export a layer. Confirm placement with Apply transform.
- **Layers → Match my palette** snaps solid colors and gradient stops to the closest swatches. Undo reverses the change. Applying this to a portrait can change skin tones.

## Palettes and styles

- **Brand kits** saves six swatches with the current style in IndexedDB. Select a kit to apply it to your next generation. Save with an existing name to update it. Flat vector and Gradient work well with custom colors. Mono, Line art and Retro use their own color treatments.
- **References** accepts 1–10 PNG, JPG or WebP images. **Save local style** samples colors using median cut, suggests a rendering preset and saves it on this device. Original files stay in the browser. This feature does not train a model.
- **Layers → Recolor artwork** changes existing colors in the current image. Generation settings affect future illustrations.

![Editing a color palette](docs/palette.png)

## Trace and edit

Drop up to 20 PNG, JPG or WebP files onto the workspace or use **Vectorize**. Each file can be up to 20 MB and 50 megapixels. Choose 4–8 colors for logos or 12–24 for photos. Low, Medium and High sample up to 360, 640 and 960 pixels on the longest side. Background removal samples the corners and follows connected areas from the border. Adjust Edge tolerance if the subject touches the edges. Enclosed areas are preserved. Enable Match my palette for exact ink mapping. You can also paste images from the clipboard. Cancel stops local tracing or waiting for a remote job. Already-submitted remote jobs can still finish.

Forma processes the queue one file at a time in browser workers. Select a successful file to compare **Original** and **Vector** while the source is loaded. **Download SVGs (.zip)** includes successful results in input order, with a numeric prefix to avoid collisions. Failed files are marked individually. Tracing never sends your images to a server.

Use the curved path button beside the pointer to select a shape. Drag a square anchor, round curve handle, or the whole shape. Change its color, delete it, or choose **Done**. The editor converts edited geometric primitives to paths and approximates arcs with cubic Béziers. Use the hand to pan, the wheel or +/− to zoom, the percentage for actual size, and the corner icon to fit.

![Editing curve handles and anchors](docs/paths.png)

**History** stores up to 24 versions in this browser. Ctrl or Cmd + Z undoes a change. Add Shift to redo. Editing an older version replaces later history. The loaded source files and batch queue are temporary. Export important work before clearing browser storage.

| Export | Use |
| --- | --- |
| SVG | Editable paths in Illustrator, Figma and Inkscape. Open in Adobe Illustrator and use Save As for a native .ai document. |
| Optimized SVG | Smaller web asset. Keep the regular SVG as your editable master. |
| PDF | Vector document for sharing and print. Check complex effects before printing. |
| PNG | Lossless raster output with transparency at 0.25× to 4×. |
| WebP | Compressed image with transparency in supporting browsers. |
| JPG | A flattened copy on white. |

If an embedded preview blocks a download, use **Export → Preview & save** and open the file in a new tab. Press Ctrl or Cmd + S there. If tabs are blocked, copy the local file address into a new tab in the same browser while the dialog remains open. You can also right-click the full-resolution image. The temporary address stays on your device and expires when you close the dialog or change export settings.

Raster exports are limited to 8,192 pixels per side and 32 megapixels. The app does not write proprietary .ai files directly.

## Optional open-ended prompts with ComfyUI

The studio can send prompts to your own [ComfyUI](https://github.com/Comfy-Org/ComfyUI) installation. This is disabled by default. No model or GPU hosting comes with Forma. For a Core i3 Windows computer, run the editor on the PC and use a separate GPU machine for inference if available. CPU generation can exceed the 15-minute request timeout. Check model licensing and hosting costs before use.

1. Install ComfyUI and place a licensed SDXL checkpoint in its `models/checkpoints` directory. Test generation in ComfyUI first.
2. Copy `.env.example` to `.env.local` in Forma. Set `COMFY_CHECKPOINT` to the exact filename. The built-in workflow uses 30 sampling steps.
3. Set `COMFY_URL` to the address reachable from the Next.js server. The default loopback address works when both services run on the same machine. A cloud preview cannot reach your PC through loopback. For remote access, use a trusted private network or authenticated HTTPS proxy. Set `COMFY_TOKEN` for an upstream bearer token. Keep ComfyUI off the public internet.
4. Set `FORMA_ACCESS_TOKEN` to a long random secret, restart Forma, open the engine menu and expand **ComfyUI** and enter that same Forma secret. Keep secrets out of Git. Prompts, style and palette go to the configured server. The model may approximate colors.
5. Generate, then compare the returned image with the editable trace. The browser traces at up to 960 pixels and 24 colors. Save the original from **Export** before switching work.

For other models such as FLUX, install the required models and nodes on your GPU machine. Export a working ComfyUI graph in **API format** as `forma-workflow.json` in the Forma project root. Replace an entire prompt input value with the JSON string `"{{prompt}}"`. Optional input placeholders are `"{{negative}}"`, `"{{seed}}"`, `"{{width}}"` and `"{{height}}"`. Numeric placeholders become numbers at runtime. Include a Save Image node. Set `COMFY_WORKFLOW=forma-workflow.json` and restart Forma. Only use trusted workflows.

## Optional Recraft AI

This is an opt-in paid third-party service. Skip it to stay with the free tools.

1. Open the engine selector below the prompt and enter your own [Recraft API key](https://www.recraft.ai/docs/api-reference/getting-started) on a trusted installation over HTTPS or localhost.
2. For an open-ended prompt, use **Generate · Uses credits**. Reference images are optional. The server forwards the key, prompt, palette, dimensions and style settings to Recraft for native vector generation.
3. To create a reusable AI style, open **References**, choose your own images, give the style a new name and expand **Optional paid AI style**. **Create with Recraft · Uses credits** sends resized JPEG copies through this server to Recraft. Recraft creates and stores a style for the `recraftv3_vector` model. Forma saves its ID and palette in the browser for future generations. Removing the local entry leaves the provider's copy intact. This uses Recraft's reference-style service, not a separately fine-tuned model.

The app stores the API key in memory until reload or switching to a free engine. It is excluded from saved presets and project history. The server uses fixed provider URLs. Avoid logging request bodies. The SVG importer keeps common shapes, gradients and transforms and discards scripts, external references and unsupported markup. Complex appearances may differ.

## Development

```sh
npm test
npm run build
npm start
```

Optional browser regression test with a running trusted production build on port 3000, in a separate terminal and Python environment.

```sh
python -m pip install playwright Pillow nbformat vtracer==0.6.11
python -m playwright install chromium
python tests/browser.py
python tests/exports.py
```

The browser test simulates GPU responses, including quota errors, and exercises the actual browser tracer and notebook code. It checks SVG colors, layer edits, imports, export formats, original image recovery, snapshots and screen widths from 320 to 1440 pixels. It writes test files inside the ignored `test-results` directory. It does not test live GPU providers or Windows shell behavior.

The tests exercise the generator, palettes, color extraction, path manipulation, ZIP contents, input validation and mocked ZeroGPU, Recraft and ComfyUI requests. They require no API key or credits. The production build includes TypeScript checks. Use a Node.js host supporting Next.js route handlers. Before hosting for others, add authentication, rate limiting and request size limits.

| Area | Files |
| --- | --- |
| Editor, history and batch queue | `app/page.tsx`, `app/workspace.tsx`, `lib/batch.ts` |
| Brand kits, colors and references | `app/library.tsx`, `app/palette.tsx`, `lib/reference.ts` |
| Geometry and controls | `app/path-editor.tsx`, `lib/geometry.ts` |
| Server routes | `app/api/generate/route.ts`, `app/api/styles/route.ts`, `app/api/comfy/route.ts`, `lib/comfy.ts` |
| Direct generation | `lib/providers.ts`, `app/api/workers-ai/route.ts`, `lib/zero.ts`, `lib/gpu-trace.worker.ts`, `scripts/vtracer-loader.cjs` |
| Notebook handoff | `app/cloud.tsx`, `public/Forma-Cloud.ipynb`, `lib/brief.ts`, `lib/cloud-result.ts` |
| Design tools | `app/insert.tsx`, `app/placement.tsx`, `lib/elements.ts`, `app/projects.tsx` |
| Local illustrations | `lib/city.ts`, `lib/studio.ts`, `lib/match.ts`, `lib/local.ts`, `lib/scenes.ts`, `lib/coast.ts`, `lib/art.ts` |
| Tracing, import and export | `lib/trace.worker.ts`, `lib/files.ts`, `lib/publish.ts` |

## Credits

[Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft is distributed under the MIT license via Iconify. The license notice is embedded in SVGs that use these objects. Interface icons come from Lucide. Inter is served locally through Fontsource. Image tracing uses [ImageTracerJS](https://github.com/jankovicsandras/imagetracerjs) for uploads and [VTracer](https://github.com/visioncortex/vtracer) for Free GPU results. SVG geometry and ZIP generation use svgpath and fflate.

Outlined type uses opentype.js and Latin subsets of Inter, Fraunces and IBM Plex Mono via Fontsource. The OFL notices are in [public/fonts](public/fonts). The optional cloud notebook runs Diffusers and VTracer.
