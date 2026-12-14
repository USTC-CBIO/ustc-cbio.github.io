# CBIO Lab — Computational Biology and Intelligent Omics

[CBIO Lab at USTC](https://ustc-cbio.github.io/) publishes its English and Chinese
website from this repository. The HTML in the repository root is the source for
GitHub Pages. You can edit and preview it directly with Python 3.

## Preview

Run this command from the repository root.

```sh
python3 -m http.server 18427 --bind 127.0.0.1
```

Open the [English homepage](http://127.0.0.1:18427/?lang=en) or
[Chinese homepage](http://127.0.0.1:18427/?lang=zh). The language selector
remembers the visitor's choice.

## Update content

- Edit English copy in the corresponding HTML file and update the matching
  English keys and Chinese translations in `zh.js`. The language switcher uses
  `i18n.js`.
- Edit members in `team.html` and put photos in `assets/avatars/`. Keep the three
  faculty profiles in `index.html` in sync. Both pages use `people.css` and
  `people.js` for the portraits and details.
- Add articles to `news.html` and videos to `media.html`. Update the featured
  items on the homepage when appropriate.
- Keep paper, code and data links together in `publications.html`.
  `data-code.html` redirects visitors who use the old address.

## Check and deploy

Refresh the cache keys after changing stylesheets or scripts, then run the tests.

```sh
python3 tools/refresh_assets.py
python3 -B -m unittest discover -s tests
```

Commit the updated HTML alongside the changed files. A push to `main` triggers
the [Pages workflow](.github/workflows/pages.yml), which runs the tests and
packages the public files in `_site/` for deployment. GitHub also builds Pages
directly from the branch. Keep `_config.yml` in sync with the workflow when
adding development files so both builds serve the same site.
