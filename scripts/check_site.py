#!/usr/bin/env python3
"""Lightweight static checks for the NOËL Christmas site.

The check intentionally uses only the Python standard library plus Node.js for
JavaScript syntax validation, so it can run in a fresh GitHub Actions runner.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import tempfile
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REQUIRED_FILES = [
    "index.html",
    "README.md",
    "manifest.webmanifest",
    "sw.js",
    "robots.txt",
    "sitemap.xml",
    ".nojekyll",
    "assets/icon.svg",
    "assets/og.svg",
    "assets/styles.css",
    "assets/features.css",
    "assets/app.js",
    "assets/card.js",
    "assets/fireworks.js",
]
VOID_ELEMENTS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
    "meta", "param", "source", "track", "wbr",
}


class TagBalanceParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.stack: list[str] = []
        self.errors: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag not in VOID_ELEMENTS:
            self.stack.append(tag)

    def handle_endtag(self, tag: str) -> None:
        if tag in VOID_ELEMENTS:
            return
        if not self.stack:
            self.errors.append(f"unexpected closing tag </{tag}>")
            return
        if self.stack[-1] == tag:
            self.stack.pop()
            return
        if tag in self.stack:
            while self.stack and self.stack[-1] != tag:
                self.errors.append(f"unclosed tag <{self.stack.pop()}>")
            self.stack.pop()
        else:
            self.errors.append(f"stray closing tag </{tag}>")


def run_node_check(script: str, label: str) -> list[str]:
    errors: list[str] = []
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as file:
        file.write(script)
        path = Path(file.name)
    try:
        result = subprocess.run(
            ["node", "--check", str(path)],
            text=True,
            capture_output=True,
            check=False,
        )
        if result.returncode != 0:
            errors.append(f"{label} syntax check failed:\n{result.stderr.strip()}")
    except FileNotFoundError:
        errors.append("Node.js is required for JavaScript syntax checks.")
    finally:
        path.unlink(missing_ok=True)
    return errors


def main() -> int:
    errors: list[str] = []

    for relative_path in REQUIRED_FILES:
        if not (ROOT / relative_path).is_file():
            errors.append(f"missing required file: {relative_path}")

    html_path = ROOT / "index.html"
    html = html_path.read_text(encoding="utf-8") if html_path.exists() else ""

    required_html_terms = [
        'lang="zh-CN"',
        'name="description"',
        'property="og:title"',
        'property="og:image"',
        'name="twitter:card"',
        'rel="canonical"',
        'id="wishForm"',
        'id="giftModal"',
        'id="soundBtn"',
        'id="cardForm"',
        'id="downloadCardPng"',
        'id="fireworksBtn"',
        'id="fireworksCanvas"',
    ]
    for term in required_html_terms:
        if term not in html:
            errors.append(f"index.html is missing required marker: {term}")

    parser = TagBalanceParser()
    parser.feed(html)
    if parser.errors:
        errors.extend(parser.errors)
    if parser.stack:
        errors.append(f"unclosed HTML tags at end: {', '.join(parser.stack)}")

    inline_scripts = re.findall(
        r"<script(?![^>]*\btype=[\"']application/ld\+json[\"'])(?:\s[^>]*)?>(.*?)</script>",
        html,
        flags=re.S | re.I,
    )
    inline_scripts = [script for script in inline_scripts if script.strip()]
    for index, script in enumerate(inline_scripts, start=1):
        errors.extend(run_node_check(script, f"inline script #{index}"))

    sw_path = ROOT / "sw.js"
    if sw_path.exists():
        errors.extend(run_node_check(sw_path.read_text(encoding="utf-8"), "sw.js"))

    app_path = ROOT / "assets/app.js"
    if app_path.exists():
        errors.extend(run_node_check(app_path.read_text(encoding="utf-8"), "assets/app.js"))

    for script_name in ("assets/card.js", "assets/fireworks.js"):
        script_path = ROOT / script_name
        if script_path.exists():
            errors.extend(run_node_check(script_path.read_text(encoding="utf-8"), script_name))

    manifest_path = ROOT / "manifest.webmanifest"
    if manifest_path.exists():
        try:
            json.loads(manifest_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            errors.append(f"manifest.webmanifest is invalid JSON: {exc}")

    if errors:
        print("Site check failed:")
        for error in errors:
            print(f"- {error}")
        return 1

    print("Site check passed: files, HTML structure, metadata, external JS, service worker and manifest are valid.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
