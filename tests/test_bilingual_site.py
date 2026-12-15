import hashlib
import re
import unittest
from pathlib import Path


ROOT = Path(__file__).parents[1]
PAGES = (
    "index.html",
    "research.html",
    "team.html",
    "publications.html",
    "news.html",
    "media.html",
    "media-talk.html",
    "contact.html",
)


class BilingualSiteTests(unittest.TestCase):
    def test_language_switcher_and_shared_runtime(self):
        for name in PAGES:
            html = (ROOT / name).read_text(encoding="utf-8")
            with self.subTest(page=name):
                self.assertIn('lang="en"', html)
                self.assertIn('data-page="', html)
                self.assertNotIn("noindex", html)
                self.assertIn('data-lang="zh"', html)
                self.assertIn('data-lang="en"', html)
                self.assertIn('src="navigation.js', html)
                self.assertLess(html.index('src="zh.js'), html.index('src="i18n.js'))

    def test_local_assets_and_cache_keys(self):
        referenced = set()
        for name in PAGES:
            html = (ROOT / name).read_text(encoding="utf-8")
            for url in re.findall(r'(?:href|src)="([^"]+)"', html):
                if url.startswith(("https://", "mailto:", "#")):
                    continue
                path, _, version = url.split("#")[0].partition("?v=")
                asset = ROOT / path
                referenced.add(asset)
                with self.subTest(page=name, asset=url):
                    self.assertTrue(asset.is_file())
                    if asset.suffix in (".css", ".js"):
                        self.assertEqual(version, hashlib.sha256(asset.read_bytes()).hexdigest()[:10])
        for folder in ("assets", "images"):
            for asset in (ROOT / folder).rglob("*"):
                if asset.is_file():
                    self.assertIn(asset, referenced, f"Unreferenced asset: {asset.name}")

    def test_navigation_arrows_are_decorative_vectors(self):
        for name in (*PAGES, "zh.js"):
            html = (ROOT / name).read_text(encoding="utf-8")
            self.assertNotRegex(html, r"[↗←↓]", name)
            for icon in re.findall(r'<svg class="link-arrow[^"]*"[^>]*>.*?</svg>', html):
                self.assertIn('aria-hidden="true"', icon, name)
                self.assertIn("<path ", icon, name)
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('Meet the team<svg class="link-arrow"', home)
        self.assertIn("stroke:currentColor", (ROOT / "cbio.css").read_text(encoding="utf-8"))

    def test_home_opens_with_the_full_name_once(self):
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        opening = home.split('<section id="top"', 1)[1].split("</section>", 1)[0]
        title = "Computational Biology and Intelligent Omics"
        self.assertIn(f"<h1>{title}</h1>", opening)
        self.assertEqual(opening.count(title), 1)
        self.assertIn('data-view="map"', opening)
        self.assertIn('data-view="image"', opening)

    def test_named_research_projects_remain_exact(self):
        corpus = "\n".join((ROOT / page).read_text(encoding="utf-8") for page in PAGES)
        for project in ("stPainter", "DeepSpatial", "DriftST"):
            self.assertIn(project, corpus)

    def test_team_cards_include_only_name_title_and_affiliation(self):
        team = (ROOT / "team.html").read_text(encoding="utf-8")
        cards = re.findall(r'<article class="person" id="([^"]+)">(.*?)</article>', team, re.S)
        self.assertEqual(len(cards), 14)
        titles = ["Associate Researcher", "Professor", "Professor", "MSc", "MSc"]
        titles += ["Undergraduate"] * 5 + ["MD", "MD", "Undergraduate", "Undergraduate"]
        self.assertEqual([key for key, _ in cards[-4:]],
                         ["yiming-luo", "keyan-wang", "shengyuan-zhou", "pengfei-guan"])
        for i, (key, card) in enumerate(cards):
            with self.subTest(person=key):
                self.assertIn('aria-expanded="false"', card)
                self.assertIn(f'aria-describedby="{key}-details"', card)
                self.assertIn(f'id="{key}-details"', card)
                self.assertIn('src="assets/avatars/', card)
                affiliation = ("Peking University Cancer Hospital" if i >= 10
                               else "University of Science and Technology of China")
                fields = [text.strip() for text in re.split("<[^>]+>", card) if text.strip()]
                self.assertEqual(fields, [titles[i], affiliation, key.replace("-", " ").title()])
        self.assertIn('src="assets/avatars/yuhang-yang.jpg"', team)

    def test_home_faculty_matches_team_and_uses_hover(self):
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        team = (ROOT / "team.html").read_text(encoding="utf-8")
        for html in (home, team):
            self.assertIn('href="people.css', html)
            self.assertIn('src="people.js', html)
        people = (ROOT / "people.css").read_text(encoding="utf-8")
        self.assertIn(".person:hover", people)
        self.assertIn("aspect-ratio:1", people)
        leaders = re.findall(r'<a href="team.html#([^"]+)" class="person"(.*?)</a>', home, re.S)
        self.assertEqual([key for key, _ in leaders], ["kai-zhang", "qi-liu", "enhong-chen"])
        for key, card in leaders:
            profile = team.split(f'<article class="person" id="{key}">', 1)[1].split("</article>", 1)[0]
            self.assertIn(profile.split("<h3>")[0].strip(), card)
            self.assertIn(f'id="{key}-name"', card)

    def test_publications_link_to_their_own_resources(self):
        content = (ROOT / "publications.html").read_text(encoding="utf-8")
        articles = re.findall(r'<article\b[^>]*>(.*?)</article>', content, re.DOTALL)
        expected = {
            "s41467-026-76552-x": [
                ("https://github.com/yyh030806/stPainter", "Code"),
                ("https://github.com/yyh030806/stPainter/blob/main/download.py", "Data"),
            ],
            "2026.04.28.721395v2": [
                ("https://github.com/yyh030806/DeepSpatial", "Code"),
                ("https://drive.google.com/drive/folders/11MICO4KmGRDlKfFf6LQ_aZC3mtF9NrNG?usp=sharing", "Data"),
                ("https://yyh030806.github.io/DeepSpatial/", "Homepage"),
            ],
            "2607.04740": [("https://github.com/yyh030806/DriftST", "Code")],
        }
        for paper_id, links in expected.items():
            with self.subTest(paper=paper_id):
                rows = [article for article in articles if paper_id in article]
                self.assertEqual(len(rows), 1)
                resource_links = re.findall(
                    r'<a\s+href="([^"]+)"[^>]*>(?:(?!</a>).)*?<span>(Code|Data|Homepage)</span>\s*<svg class="link-arrow"[^>]*>.*?</svg>\s*</a>',
                    rows[0],
                    re.DOTALL,
                )
                self.assertEqual(resource_links, links)

    def test_main_navigation_uses_the_merged_publications_page(self):
        for page_name in PAGES:
            content = (ROOT / page_name).read_text(encoding="utf-8")
            navigation = re.search(r'<nav id="menu"[^>]*>(.*?)</nav>', content, re.DOTALL)
            self.assertIsNotNone(navigation, page_name)
            self.assertEqual(navigation.group(1).count('href="publications.html"'), 1, page_name)
            self.assertNotIn('href="data-code.html"', navigation.group(1), page_name)

    def test_old_data_code_url_redirects_to_publications(self):
        content = (ROOT / "data-code.html").read_text(encoding="utf-8")
        self.assertRegex(content, r'<meta\s+http-equiv="refresh"\s+content="0;\s*url=publications\.html">')
        self.assertIn('href="publications.html"', content)

    def test_contact_uses_current_yuhang_email(self):
        content = (ROOT / "contact.html").read_text(encoding="utf-8")
        self.assertIn("yyh20030806@mail.ustc.edu.cn", content)
        self.assertNotIn("3279325045@qq.com", content)

    def test_pages_use_the_current_logo_favicon(self):
        for page_name in PAGES:
            content = (ROOT / page_name).read_text(encoding="utf-8")
            self.assertIn("assets/cbio-lab-favicon.png", content, page_name)

    def test_news_and_media_preserve_stories_and_video_links(self):
        news = (ROOT / "news.html").read_text(encoding="utf-8")
        media = (ROOT / "media.html").read_text(encoding="utf-8")
        detail = (ROOT / "media-talk.html").read_text(encoding="utf-8")
        self.assertIn("Painting the Missing Genes", news)
        self.assertIn('href="https://communities.springernature.com/posts/', news)
        self.assertIn('id="lab-update"', news)
        self.assertIn("CBIO Lab is taking shape", news)
        self.assertNotIn('id="evo-2"', news)
        self.assertIn('id="evo-2"', media)
        self.assertIn('src="assets/evo2-bilibili-cover.jpg"', media)
        self.assertIn('href="media-talk.html"', media)
        self.assertIn('href="media.html#evo-2"', detail)
        self.assertIn("media.html", (ROOT / "navigation.js").read_text(encoding="utf-8"))

    def test_news_and_media_are_separate_navigation_entries(self):
        for name in PAGES:
            html = (ROOT / name).read_text(encoding="utf-8")
            for region in ("header", "footer"):
                content = html.split(f"<{region}", 1)[1].split(f"</{region}>", 1)[0]
                for page in ("news", "media"):
                    self.assertEqual(content.count(f'href="{page}.html"'), 1, name)

    def test_cover_art_and_contact_photo(self):
        for name in ("index.html", "contact.html"):
            self.assertIn('src="images/ustc-gate.jpg"', (ROOT / name).read_text(encoding="utf-8"))
        for name in ("news.html", "media.html"):
            self.assertIn('class="atmosphere"', (ROOT / name).read_text(encoding="utf-8"))

    def test_media_library_has_ordered_unique_recordings(self):
        media = (ROOT / "media.html").read_text(encoding="utf-8")
        catalog = (ROOT / "media-talk.js").read_text(encoding="utf-8")
        zh = (ROOT / "zh.js").read_text(encoding="utf-8")
        cards = re.findall(r'<article class="screening" id="([^"]+)">(.*?)</article>', media, re.S)
        self.assertGreaterEqual(len(cards), 20)
        dates = []
        for idx, (slug, card) in enumerate(cards):
            number = len(cards) - idx
            self.assertIn(f"#{number:02} ", card)
            if number == 15:
                self.assertIn("Seminar #15", card)
            expected_href = "media-talk.html" if slug == "evo-2" else f"media-talk.html#{slug}"
            self.assertIn(f'href="{expected_href}"', card)
            match = re.search(r'<time datetime="([\d-]+)">([^<]+)</time>', card)
            dates.append(match[1])
            self.assertRegex(match[2], r"^[A-Z][a-z]+ \d{1,2}, \d{4}$")
            self.assertIn(f'"{match[2]}":', zh)
            self.assertTrue((ROOT / re.search(r'<img src="([^"]+)"', card)[1]).is_file())
            self.assertIn(f"'{slug}': {{", catalog)
        self.assertEqual(dates, sorted(dates, reverse=True))
        videos = re.findall(r"bvid: '(BV\w{10})'", catalog)
        self.assertEqual(len(set(videos)), len(cards))
        for field in ("byline", "title", "pageTitle", "description", "summary", "sectionLabel", "playLabel", "iframeTitle"):
            for value in re.findall(rf"{field}: '([^']+)'", catalog):
                with self.subTest(field=field, value=value):
                    self.assertIn(f'"{value}":', zh)

    def test_media_talk_embeds_the_requested_bilibili_video(self):
        detail = (ROOT / "media-talk.html").read_text(encoding="utf-8")
        self.assertIn('class="video-frame"', detail)
        self.assertIn("bvid=BV1b6b66uEZM", detail)
        self.assertIn("Evo 2: Genome Modeling and Design across the Tree of Life", detail)
        self.assertLess(detail.index('src="media-talk.js'), detail.index('src="i18n.js'))

    def test_pages_use_the_shared_footer(self):
        for page_name in PAGES:
            content = (ROOT / page_name).read_text(encoding="utf-8")
            self.assertIn('class="ending-footer ending-cbio"', content, page_name)
            self.assertIn('class="ending-links"', content, page_name)
            self.assertNotIn('id="source-notes"', content, page_name)
            self.assertNotIn("<summary>", content.split("<footer", 1)[1], page_name)
            self.assertIn('src="assets/cbio-lab-logo.png"', content, page_name)


if __name__ == "__main__":
    unittest.main()
