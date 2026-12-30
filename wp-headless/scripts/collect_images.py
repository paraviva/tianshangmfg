#!/usr/bin/env python3
"""Download source images from tianshangxs.com into frontend/public/images.

Produces content-seed/image-manifest.json mapping original CDN URL -> local path.
Run: python wp-headless/scripts/collect_images.py
"""
import json
import os
import re
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = "http://www.tianshangxs.com"
OUT = ROOT / "frontend" / "public" / "images"
MANIFEST = ROOT / "wp-headless" / "content-seed" / "image-manifest.json"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; Echo5F-Migration/1.0)"}


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    return urllib.request.urlopen(req, timeout=25).read().decode("gbk", "ignore")


def clean_cdn(url: str) -> str:
    url = url.strip()
    if url.startswith("//"):
        url = "https:" + url
    url = url.split("?")[0]
    return url


def download(url: str, dest: Path) -> bool:
    if dest.exists() and dest.stat().st_size > 1024:
        return True
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        data = urllib.request.urlopen(req, timeout=30).read()
        if len(data) < 512:
            return False
        dest.write_bytes(data)
        return True
    except Exception as exc:  # noqa: BLE001
        print(f"  [skip] {url}: {exc}")
        return False


def filename_from(url: str, prefix: str, index: int) -> str:
    base = os.path.basename(urllib.parse.urlparse(url).path)
    stem, ext = os.path.splitext(base)
    ext = ext.lower() if ext.lower() in (".jpg", ".jpeg", ".png", ".webp", ".gif") else ".jpg"
    safe = re.sub(r"[^a-zA-Z0-9_-]", "", stem)[:48]
    return f"{prefix}-{index:02d}-{safe}{ext}"


def main() -> None:
    manifest: dict[str, str] = {}

    # 1. Product images (3 catalogue pages -> detail pages)
    prod_urls: list[tuple[str, str]] = []
    for page in (1, 2, 3):
        html = fetch(f"{BASE}/products/28741574_0_0_{page}.html")
        for href, title in re.findall(
            r'<a[^>]+href=["\'](/pro_\d+\.html)["\'][^>]*>(.*?)</a>', html, re.S | re.I
        ):
            title = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", title)).strip()
            if title and (href, title) not in prod_urls:
                prod_urls.append((href, title))

    for idx, (href, title) in enumerate(prod_urls, 1):
        html = fetch(BASE + href)
        imgs = re.findall(r'(?:bsrc|data-imgsrc)="([^"]+)"', html)
        seen = set()
        for j, raw in enumerate(imgs, 1):
            url = clean_cdn(raw)
            if url in seen or "loading-wait" in url:
                continue
            seen.add(url)
            name = filename_from(url, "prod", idx * 10 + j)
            dest = OUT / "products" / name
            if download(url, dest):
                manifest[url] = f"/images/products/{name}"
        print(f"products {idx}/{len(prod_urls)}: {title}")

    # 2. Engineering case images
    html = fetch(f"{BASE}/pro_28738416_0_0_1.html")
    cases = re.findall(r'data-sub-html="([^"]+)"[^>]*data-src="([^"]+)"', html)
    for idx, (caption, raw) in enumerate(cases, 1):
        url = clean_cdn(raw)
        name = filename_from(url, "case", idx)
        dest = OUT / "cases" / name
        if download(url, dest):
            manifest[url] = f"/images/cases/{name}"
    print(f"cases: {len(cases)}")

    # 3. About / factory / banner images
    about_urls = [
        "https://aimg8.dlssyht.cn/u/2317991/module/simplepicbackground/11329/22657800_1766113549.png?x-oss-process=image/resize,m_fixed,w_490,h_260,limit_0",
        "https://aimg8.dlssyht.cn/u/2317991/module/simplepicbackground/11329/22657841_1766113692.png?x-oss-process=image/resize,m_fixed,w_490,h_260,limit_0",
        "https://aimg8.dlssyht.cn/u/2317991/module/simplepicbackground/11329/22657837_1766113669.png?x-oss-process=image/resize,m_fixed,w_490,h_260,limit_0",
        "https://aimg8.dlssyht.cn/u/2317991/module/simplepicbackground/11329/22657821_1766113615.png?x-oss-process=image/resize,m_fixed,w_490,h_260,limit_0",
        "https://aimg8.dlssyht.cn/u/2317991/ev_user_module_content_tmp/11326/22650538_1766045499.png?t=1129",
    ]
    for idx, raw in enumerate(about_urls, 1):
        url = clean_cdn(raw)
        name = filename_from(url, "about", idx)
        dest = OUT / "about" / name
        if download(url, dest):
            manifest[url] = f"/images/about/{name}"

    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"manifest: {len(manifest)} images -> {MANIFEST}")


if __name__ == "__main__":
    main()
