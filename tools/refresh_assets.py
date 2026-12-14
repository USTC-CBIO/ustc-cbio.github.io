"""Refresh the cache keys for local stylesheets and scripts in the site HTML."""

import hashlib
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ASSET = re.compile(r'\b(src|href)="((?:[\w-]+/)*[\w.-]+\.(?:css|js))(?:\?v=[0-9a-f]+)?"')


def versioned_url(match):
    attr, path = match.groups()
    version = hashlib.sha256((ROOT / path).read_bytes()).hexdigest()[:10]
    return f'{attr}="{path}?v={version}"'


def main():
    for page in sorted(ROOT.glob("*.html")):
        html = page.read_text(encoding="utf-8")
        updated = ASSET.sub(versioned_url, html)
        if html != updated:
            page.write_text(updated, encoding="utf-8")
            print(f"Updated {page.name}")


if __name__ == "__main__":
    main()
