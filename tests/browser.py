"""Run against a trusted production build on 127.0.0.1:3000. No GPU or external provider calls."""

from playwright.sync_api import sync_playwright, expect
import io, zipfile, sys, os, re, shutil
from pathlib import Path
from xml.etree import ElementTree as ET
from PIL import Image
import nbformat, types

root = Path(__file__).resolve().parents[1]
work = root / "test-results"
work.mkdir(exist_ok=True)
os.chdir(work)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=shutil.which("chromium"))
    page = b.new_page(viewport={"width": 1366, "height": 768})
    page.set_default_timeout(20000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda e: print(e.text[:250]) if e.type == "error" else None)
    page.goto("http://127.0.0.1:3000", wait_until="networkidle", timeout=90000)
    btn = lambda name: page.get_by_role("button", name=name, exact=True)
    click = lambda name: btn(name).click()
    label = lambda s: page.get_by_label(s, exact=True)

    def save(name):
        page.wait_for_timeout(200)
        img = Image.open(io.BytesIO(page.screenshot()))
        img.thumbnail((990, 650))
        img.save(name + ".png")

    def download(name):
        with page.expect_download(timeout=12000) as d:
            click(name)
        return Path(d.value.path()).read_bytes()

    def svg():
        click("Export")
        click("SVG")
        return download("Download SVG").decode()

    try:
        expect(btn("Projects")).to_be_enabled()
        save("desk")
        page.screenshot(path="newdesk.png")
        click("Export")
        click("PNG")
        Path("paper.png").write_bytes(download("Download PNG"))
        with Image.open("paper.png") as image:
            image.resize((480, 480)).save("demo.png")
        shutil.copyfile("demo.png", "paper.png")
        click("Collection")
        click("City stories")
        Path("City-stories.zip").write_bytes(download("Download collection · 6 SVGs"))
        page.screenshot(path="cityset.png")
        click("Close")
        click("Projects")
        label("Copy name").fill("Original copy")
        click("Save copy")
        expect(btn("Original copy")).to_be_visible()
        click("Blank canvas · 1:1")
        click("Insert")
        click("Text")
        label("Text to outline").fill("Studio 01")
        for f in ["Fraunces", "IBM Plex Mono", "Inter"]:
            label("Typeface").select_option(f)
            expect(btn("Add lettering")).to_be_enabled()
        save("lettering")
        click("Add lettering")
        assert "Studio 01" in svg()
        click("Insert")
        click("Star")
        click("Add shape")
        click("Layers")
        click("Transform Star")
        label("Layer name").fill("Bright star")
        label("Scale").fill("80")
        click("Flip Y")
        label("Opacity").fill("75")
        save("layer")
        click("Copy")
        click("Transform Bright star copy")
        click("Delete")
        click("Close layers")
        data = svg()
        assert "scale(0.8 -0.8)" in data and "star copy" not in data
        click("Projects")
        click("Original copy")
        click("Layers")
        click("Transform Laptop")
        label("Scale").fill("87")
        click("Apply transform")
        click("Close layers")
        assert "scale(0.87)" in svg()
        label("Import SVG").set_input_files(
            {"name": "art.svg", "mimeType": "image/svg+xml", "buffer": data.encode()}
        )
        expect(page.locator(".title span")).to_have_text("art")
        click("Undo")
        expect(page.locator(".title span")).to_have_text("Original copy")
        click("Redo")
        expect(page.locator(".title span")).to_have_text("art")
        after = svg()
        assert "Bright star" in after and "Studio 01" in after
        page.locator("#prompt").fill(
            "An artist in Lagos with a yellow umbrella and a red bicycle"
        )
        click("Free GPU")
        click("Colab AI")
        label("Number of images").select_option("2")
        label("Colab seed").fill("13")
        save("cloud")
        page.screenshot(path="newcloud.png")
        notebook = download("Download preset notebook")
        doc = nbformat.reads(notebook.decode(), as_version=4)
        nbformat.validate(doc)
        for cell in doc.cells:
            if cell.cell_type == "code":
                compile(cell.source, "notebook", "exec")

        def studio(**kwargs):
            assert "Lagos" in kwargs["prompt"] and kwargs["width"] == 1024
            return types.SimpleNamespace(images=[Image.open("paper.png")])

        fake = types.SimpleNamespace(
            Generator=lambda **kw: types.SimpleNamespace(manual_seed=lambda n: n)
        )
        env = {"studio": studio, "torch": fake}
        sys.modules["IPython.display"] = types.SimpleNamespace(display=lambda *a: None)
        # Only execute the checked-out notebook code, with the brief supplied as data.
        template = nbformat.read(root / "public/Forma-Cloud.ipynb", as_version=4)
        encoded = re.search(
            r'^embedded = "([a-zA-Z0-9+/=]+)"$', doc.cells[3].source, re.M
        )[1]
        code = template.cells[3].source.replace(
            'embedded = ""', f'embedded = "{encoded}"', 1
        )
        assert code == doc.cells[3].source
        exec(code, env)
        assert len(env["results"]) == 2

        exec(template.cells[5].source.split("try:\n    from google.colab")[0], env)
        with zipfile.ZipFile("Forma.zip") as z:
            assert z.testzip() is None
            root_svg = ET.fromstring(z.read("Forma-13.svg"))
            inks = {n.attrib["fill"] for n in root_svg.iter() if "fill" in n.attrib}
            assert inks and inks <= set(env["brand"].split())
            assert len(root_svg) > 1
        label("Import SVG").set_input_files(str(work / "Forma.zip"))
        expect(btn("Option 2")).to_be_visible()
        click("Option 2")
        expect(btn("Original")).to_be_visible()
        click("Original")
        click("Vector")
        imported = svg()
        assert "<path" in imported and "<title>Background" in imported
        click("Layers")
        click("Hide Background")
        click("Close layers")
        assert "<title>Background" not in svg()
        click("Undo")
        click("Export")
        assert download("Download original AI image").startswith(b"\x89PNG")
        click("Close")
        # Verify mixed SVG content is cleaned before rendering and export.
        sample = b'<svg width="300" height="300" xmlns="http://www.w3.org/2000/svg"><script>throw Error()</script><image href="https://example.org/a"/><ellipse rx="28" ry="73" fill="#ffe"/></svg>'
        label("Import SVG").set_input_files(
            {"name": "sample.svg", "mimeType": "image/svg+xml", "buffer": sample}
        )
        expect(page.locator(".title span")).to_have_text("sample")
        cleaned = svg()
        assert (
            "<script" not in cleaned
            and "<image" not in cleaned
            and "#ffffee" in cleaned
        )
        click("Vectorize")
        label("Choose image").set_input_files("paper.png")
        page.get_by_role("switch", name="Remove background").check()
        page.get_by_role("switch", name="Match my palette").check()
        save("vector")
        click("Vectorize image")
        expect(page.locator(".action")).to_be_enabled(timeout=24000)
        v = svg()
        fills = set(re.findall('fill="(#[0-9a-fA-F]{6})"', v))
        print("trace colors", fills)
        assert fills and fills.issubset(env["brand"].split())
        click("Export")
        click("WebP")
        assert download("Download WebP")[8:12] == b"WEBP"
        click("Generate")
        click("Local")
        page.locator("#prompt").fill("A mountain cabin")
        click("Generate four variations")
        click("Option 1")
        for w in [320, 375, 430, 768, 1024, 1440]:
            page.set_viewport_size({"width": w, "height": 900})
            page.wait_for_timeout(180)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), w
            if w in [375, 1440]:
                save("layout" + str(w))
        click("Export")
        click("PDF")
        assert download("Download PDF").startswith(b"%PDF")
        click("Export")
        click("SVG")
        label("Optimize SVG for web").check()
        assert ET.fromstring(download("Download SVG")).findall(".//{*}path")
        click("Local")
        page.locator("details.comfy").last.locator("summary").click()
        label("Forma access token").fill("test-token")
        click("Use ComfyUI")
        page.route(
            "**/api/comfy",
            lambda route: route.fulfill(
                content_type="image/png", body=Path("demo.png").read_bytes()
            ),
        )
        page.locator(".action").click()
        expect(page.locator(".caption")).to_contain_text("480")
        click("Export")
        assert download("Download original AI image") == Path("demo.png").read_bytes()
        click("Close")
        page.reload(wait_until="networkidle")
        click("Projects")
        expect(btn("Original copy")).to_be_visible()
        click("Close")
        # The last explicit choice of the two free engines persists after reloading.
        expect(btn("Generate four variations")).to_be_visible()
        click("Free GPU")
        click("Free GPU")
        label("Limit the GPU vector to my six colors").check()
        click("Close")
        host = "https://tongyi-mai-z-image-turbo.hf.space"
        url = host + "/gradio_api/file=/tmp/gradio/mock/image.png"
        requests = []
        mode = "image"

        def respond(route):
            req = route.request
            requests.append(req.url)
            if req.method == "POST":
                assert req.url == host + "/gradio_api/queue/join"
                assert "weaving" in req.post_data_json["data"][0]
                assert "authorization" not in req.headers
                route.fulfill(json={"event_id": "abc"})
            elif req.url == url:
                route.fulfill(
                    content_type="image/png",
                    body=Path("demo.png").read_bytes() if mode == "image" else b"bad",
                )
            else:
                assert "/queue/data?session_hash=" in req.url
                import json

                result = {
                    "msg": "process_completed",
                    "event_id": "abc",
                    "success": mode != "quota",
                    "output": {"data": [[{"image": {"url": url}}]]},
                }
                if mode == "quota":
                    result["output"] = {
                        "error": "You have exceeded your ZeroGPU quota (60s requested vs. 0s left)."
                    }
                data = "data: " + json.dumps(result) + "\n\n"
                route.fulfill(content_type="text/event-stream", body=data)

        page.route(host + "/**", respond)
        page.locator("#prompt").fill("A textile designer weaving an indigo moon")
        click("Generate illustration")
        expect(btn("Original")).to_have_attribute("aria-pressed", "true")
        click("Vector")
        traced = svg()
        assert "<path" in traced and "<image" not in traced
        fills = set(re.findall('fill="(#[0-9a-fA-F]{6})"', traced))
        assert fills and fills.issubset(env["brand"].split()), fills
        page.reload(wait_until="networkidle")
        expect(btn("Original")).to_be_visible()
        click("Export")
        assert download("Download original AI image") == Path("demo.png").read_bytes()
        click("Close")
        label("Auto backup").uncheck()
        mode = "quota"
        click("Generate illustration")
        expect(page.locator(".gpu-error")).to_contain_text("quota")
        expect(btn("Original")).to_be_visible()
        assert len(requests) == 5
        label("Auto backup").check()
        import base64

        image_buffer = io.BytesIO()
        Image.open("demo.png").save(image_buffer, format="WEBP")

        def horde(route):
            url = route.request.url
            if url.endswith("/async"):
                assert "weaving" in route.request.post_data_json["prompt"]
                route.fulfill(json={"id": "12345678-0000-0000-0000-000000000000"})
            elif "/check/" in url:
                route.fulfill(json={"done": True})
            else:
                assert "/status/" in url
                route.fulfill(
                    json={
                        "generations": [
                            {
                                "state": "ok",
                                "img": base64.b64encode(
                                    image_buffer.getvalue()
                                ).decode(),
                            }
                        ]
                    }
                )

        page.route("https://aihorde.net/**", horde)
        click("Generate illustration")
        expect(page.locator(".caption")).to_contain_text("AI Horde")
        click("Export")
        assert download("Download original AI image") == image_buffer.getvalue()
        click("Close")
        mode = "bad"
        click("Generate illustration")
        expect(btn("Download untraced image")).to_be_visible()
        assert download("Download untraced image") == b"bad"
        assert not errors, errors
        print("PASS")
    finally:
        print("errors", errors)
        save("lastcheck")
        b.close()
