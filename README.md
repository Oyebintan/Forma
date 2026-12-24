# Forma Studio

Generate a vector scene from a prompt, convert images into paths, and edit the result in your browser. The built-in tools work without an API key, subscription or reference images.

![Forma Studio with Creative flow](docs/studio.png)

[Open the sample SVG](docs/coastal-sunset.svg)

## Windows quick start

Install [Node.js 24 LTS](https://nodejs.org/), extract the project and double-click **Start-Forma.cmd**. Allow time for the first download and production build. Keep the window open and visit [127.0.0.1:3000](http://127.0.0.1:3000). After updating an existing installation, stop the server and run `npm ci` and `npm run build` in the project folder before launching again.

## Run locally

Install Node.js 24 with npm. Then run the following commands.

```sh
git clone https://github.com/Oyebintan/Forma.git
cd Forma
npm ci
npm run dev
```

If you downloaded the ZIP, open its project directory and run just the last two commands. Open [localhost:3000](http://localhost:3000) and keep the Next.js server running.

## Make your first illustration

1. Leave the engine on **Local**. Try “a robot under the stars”, “a dragon flying over a forest”, or “a bicycle beside a coffee cup”. The line below the prompt previews the recognized subjects as you type.
2. Select a style and aspect ratio. Open **Color palette → Edit** to pick colors, enter hex codes, or paste up to six codes separated by commas or spaces. Click **Import** for pasted codes, then **Use palette**.
3. Click **Generate** or press Ctrl or Cmd + Enter. Generate again for a variation.
4. Use **Layers** for visibility and artwork recoloring. Choose **Edit paths** in the bottom toolbar to reshape individual objects, then **Export**.

Local matches English keywords to hand-drawn scenes and up to two objects from the Microsoft Fluent Emoji Flat library. It uses templates and can miss actions, positions, adjectives, unsupported objects or complex descriptions. Prompts go to the app’s Next.js server. The preview matches text in the browser.

## Build a matching set

Open **Collection** to try Creative flow, Digital payments, Insights, Inbox, Security and Online store. Apply your own palette or choose original colors. Select a scene to edit or download all six SVGs in one ZIP with optional transparent backgrounds. The **4** button beside Generate previews four local variations. In **Layers**, adjust position, scale, rotation and stacking order.

![Six matching illustrations](docs/collection.png)

## Palettes and styles

- **Brand kits** saves six swatches with the current style in IndexedDB. Select a kit to apply it to your next generation. Save with an existing name to update it. Flat vector and Gradient work well with custom colors. Mono, Line art and Retro use their own color treatments.
- **References** accepts 1–10 PNG, JPG or WebP images. **Save local style** samples colors using median cut, suggests a rendering preset and saves it on this device. Original files stay in the browser. This feature does not train a model.
- **Layers → Recolor artwork** changes existing colors in the current image. Generation settings affect future illustrations.

![Editing a color palette](docs/palette.png)

## Trace and edit

Drop up to 20 PNG, JPG or WebP files onto the workspace or use **Vectorize**. Each file can be up to 20 MB and 50 megapixels. Choose 4–8 colors for logos or 12–24 for photos. Low, Medium and High sample up to 360, 640 and 960 pixels on the longest side. Background removal estimates the backdrop from the corners and can also remove similar foreground colors.

Forma processes the queue one file at a time in browser workers. Select a successful file to compare **Original** and **Vector** while the source is loaded. **Download SVGs (.zip)** includes successful results in input order, with a numeric prefix to avoid collisions. Failed files are marked individually. Tracing never sends your images to a server.

Use the curved path button beside the pointer to select a shape. Drag a square anchor, round curve handle, or the whole shape. Change its color, delete it, or choose **Done**. The editor converts edited geometric primitives to paths and approximates arcs with cubic Béziers. Use the hand to pan, the wheel or +/− to zoom, the percentage for actual size, and the corner icon to fit.

![Editing curve handles and anchors](docs/paths.png)

**History** stores up to 24 versions in this browser. Ctrl or Cmd + Z undoes a change. Add Shift to redo. Editing an older version replaces later history. The loaded source files and batch queue are temporary. Export important work before clearing browser storage.

| Export | Use |
| --- | --- |
| SVG | Editable paths in Illustrator, Figma and Inkscape. Open in Adobe Illustrator and use Save As for a native .ai document. |
| Optimized SVG | Smaller web asset. Keep the regular SVG as your editable master. |
| PDF | Vector document for sharing and print. Check complex effects before printing. |
| PNG | Lossless raster output with transparency at 1×, 2× or 4×. |
| JPG | A flattened copy on white. |

Raster exports are limited to 8,192 pixels per side and 32 megapixels. The app does not write proprietary .ai files directly.

## Optional open-ended prompts with ComfyUI

The studio can send prompts to your own [ComfyUI](https://github.com/Comfy-Org/ComfyUI) installation. This is disabled by default. No model or GPU hosting comes with Forma. For a Core i3 Windows computer, run the editor on the PC and use a separate GPU machine for inference if available. CPU generation can exceed the 15-minute request timeout. Check model licensing and hosting costs before use.

1. Install ComfyUI and place a licensed SDXL checkpoint in its `models/checkpoints` directory. Test generation in ComfyUI first.
2. Copy `.env.example` to `.env.local` in Forma. Set `COMFY_CHECKPOINT` to the exact filename. The built-in workflow uses 30 sampling steps.
3. Set `COMFY_URL` to the address reachable from the Next.js server. The default loopback address works when both services run on the same machine. A cloud preview cannot reach your PC through loopback. For remote access, use a trusted private network or authenticated HTTPS proxy. Set `COMFY_TOKEN` for an upstream bearer token. Keep ComfyUI off the public internet.
4. Set `FORMA_ACCESS_TOKEN` to a long random secret, restart Forma, open **Local → ComfyUI** and enter that same Forma secret. Keep secrets out of Git. Prompts, style and palette go to the configured server. The model may approximate colors.
5. Generate, then compare the returned image with the editable trace. The browser traces at up to 960 pixels and 24 colors. Save the original from **Export** before switching work.

For other models such as FLUX, install the required models and nodes on your GPU machine. Export a working ComfyUI graph in **API format** as `forma-workflow.json` in the Forma project root. Replace an entire prompt input value with the JSON string `"{{prompt}}"`. Optional input placeholders are `"{{negative}}"`, `"{{seed}}"`, `"{{width}}"` and `"{{height}}"`. Numeric placeholders become numbers at runtime. Include a Save Image node. Set `COMFY_WORKFLOW=forma-workflow.json` and restart Forma. Only use trusted workflows.

## Optional Recraft AI

This is an opt-in paid third-party service. Skip it to stay with the free tools.

1. Open the **Local** selector below the prompt and enter your own [Recraft API key](https://www.recraft.ai/docs/api-reference/getting-started) on a trusted installation over HTTPS or localhost.
2. For an open-ended prompt, use **Generate · Uses credits**. Reference images are optional. The server forwards the key, prompt, palette, dimensions and style settings to Recraft for native vector generation.
3. To create a reusable AI style, open **References**, choose your own images, give the style a new name and expand **Optional paid AI style**. **Create with Recraft · Uses credits** sends resized JPEG copies through this server to Recraft. Recraft creates and stores a style for the `recraftv3_vector` model. Forma saves its ID and palette in the browser for future generations. Removing the local entry leaves the provider's copy intact. This uses Recraft's reference-style service, not a separately fine-tuned model.

The app stores the API key in memory until reload or switching to Local. It is excluded from saved presets and project history. The server uses fixed provider URLs. Avoid logging request bodies. The SVG importer keeps common shapes, gradients and transforms and discards scripts, external references and unsupported markup. Complex appearances may differ.

## Development

```sh
npm test
npm run build
npm start
```

The tests exercise the generator, palettes, color extraction, path manipulation, ZIP contents, input validation and mocked Recraft and ComfyUI requests. They require no API key or credits. The production build includes TypeScript checks. Use a Node.js host supporting Next.js route handlers. Before hosting for others, add authentication, rate limiting and request size limits.

| Area | Files |
| --- | --- |
| Editor, history and batch queue | `app/page.tsx`, `app/workspace.tsx`, `lib/batch.ts` |
| Brand kits, colors and references | `app/library.tsx`, `app/palette.tsx`, `lib/reference.ts` |
| Geometry and controls | `app/path-editor.tsx`, `lib/geometry.ts` |
| Server routes | `app/api/generate/route.ts`, `app/api/styles/route.ts`, `app/api/comfy/route.ts`, `lib/comfy.ts` |
| Local illustrations | `lib/studio.ts`, `lib/match.ts`, `lib/local.ts`, `lib/scenes.ts`, `lib/coast.ts`, `lib/art.ts` |
| Tracing, import and export | `lib/trace.worker.ts`, `lib/files.ts`, `lib/publish.ts` |

## Credits

[Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft is distributed under the MIT license via Iconify. The license notice is embedded in SVGs that use these objects. Interface icons come from Lucide. Inter is served locally through Fontsource. Image tracing uses [ImageTracerJS](https://github.com/jankovicsandras/imagetracerjs). SVG geometry and ZIP generation use svgpath and fflate.
