from playwright.sync_api import sync_playwright
import shutil

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=shutil.which("chromium"))
    for framed in [False, True]:
        ctx = b.new_context(viewport={"width": 1366, "height": 768})
        page = ctx.new_page()
        page.on("console", lambda m: print(m.text[:170]) if m.type == "error" else None)
        page.set_default_timeout(20000)
        url = "http://127.0.0.1:3000"
        page.goto(url, wait_until="networkidle")
        if framed:
            page.set_content(
                '<iframe sandbox="allow-scripts allow-same-origin" width="1330" height="700" src="'
                + url
                + '"></iframe>'
            )
        f = page.frames[-1]
        click = lambda name: f.get_by_role("button", name=name, exact=True).click()
        for typ in ["SVG", "PNG", "JPG", "WebP", "PDF"]:
            click("Export")
            click(typ)
            if framed:
                click("Download " + typ)
                loc = f.get_by_label("Local file address")
                loc.wait_for()
                href = loc.input_value()
                assert href.startswith("blob:")
                if typ == "PDF":
                    assert (
                        f.evaluate(
                            "(url) => fetch(url).then(r => r.blob()).then(b=>b.slice(0,4).text())",
                            href,
                        )
                        == "%PDF"
                    )
                    print("Frame recovery PDF")
                    click("Close")
                    continue
                check = ctx.new_page()
                check.goto(href, wait_until="commit")
                print("Frame recovery", typ, href[:10])
                check.close()
                click("Close")
                continue
            with page.expect_download() as dl:
                click("Download " + typ)
            assert dl.value.path().stat().st_size > 100
            print(typ, "downloaded")
        ctx.close()
    b.close()
