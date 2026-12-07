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
    "media-talk.html",
    "contact.html",
)


class EnglishSiteContractTests(unittest.TestCase):
    def test_site_is_english_only(self):
        corpus = "\n".join((ROOT / page).read_text(encoding="utf-8") for page in PAGES)
        corpus += (ROOT / "script.js").read_text(encoding="utf-8")
        corpus += (ROOT / "team.js").read_text(encoding="utf-8")
        self.assertNotIn('src="i18n.js"', corpus)
        self.assertNotIn("data-i18n", corpus)
        self.assertNotIn("language-toggle", corpus)
        self.assertIsNone(re.search(r"[\u4e00-\u9fff]", corpus))

    def test_pages_keep_page_ids_and_shared_runtime(self):
        for page_name in PAGES:
            content = (ROOT / page_name).read_text(encoding="utf-8")
            self.assertIn('lang="en"', content, page_name)
            self.assertIn('data-page="', content, page_name)
            self.assertIn('src="script.js', content, page_name)

    def test_header_dimensions_keep_desktop_and_responsive_contract(self):
        styles = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.assertIn(".site-header{height:190px", styles)
        self.assertIn("@media(max-width:980px){.site-header{height:92px}", styles)
        self.assertIn("@media(max-width:640px){.site-header{height:76px}", styles)

    def test_named_research_projects_remain_exact(self):
        corpus = "\n".join((ROOT / page).read_text(encoding="utf-8") for page in PAGES)
        for project in ("stPainter", "DeepSpatial", "DriftST"):
            self.assertIn(project, corpus)

    def test_team_uses_static_information_cards(self):
        team = (ROOT / "team.html").read_text(encoding="utf-8")
        runtime = (ROOT / "team.js").read_text(encoding="utf-8")
        self.assertNotIn("data-team-profile", team)
        self.assertNotIn("data-person-id", runtime)
        self.assertIn('name: "Keyan Wang"', runtime)
        self.assertIn('role: "Direct PhD Student · Class of 2026"', runtime)
        self.assertIn('institution: "Peking University Cancer Hospital"', runtime)
        self.assertIn('class="person-institution"', runtime)
        self.assertNotIn('class="person-bio"', runtime)

    def test_academic_leadership_order_and_portraits(self):
        runtime = (ROOT / "team.js").read_text(encoding="utf-8")
        styles = (ROOT / "team-bubbles.css").read_text(encoding="utf-8")
        leaders = [runtime.index(f'name: "{name}"') for name in ("Kai Zhang", "Qi Liu", "Enhong Chen")]
        self.assertEqual(leaders, sorted(leaders))
        portraits = {
            "Kai Zhang": "assets/avatars/kai-zhang.png",
            "Qi Liu": "assets/avatars/qi-liu.png",
            "Enhong Chen": "assets/avatars/chen-enhong.png",
        }
        for name, portrait in portraits.items():
            profile = re.search(
                rf'name: "{re.escape(name)}".*?image: "([^"]+)"',
                runtime,
                re.DOTALL,
            )
            self.assertIsNotNone(profile, name)
            self.assertEqual(profile.group(1), portrait, name)
            self.assertTrue((ROOT / portrait).is_file(), portrait)
        self.assertIn('role: "Professor · Doctoral Supervisor"', runtime)
        self.assertIn(".team-leadership .team-bubble-row{grid-template-columns:repeat(3,minmax(0,1fr))}", styles)
        self.assertIn(".team-members .team-bubble-row,.team-collaborators .team-bubble-row{grid-template-columns:repeat(3,minmax(0,1fr))}", styles)
        self.assertIn(".person-bubble img{display:block;width:100%;height:100%;object-fit:contain", styles)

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
                    r'<a\s+href="([^"]+)"[^>]*>(?:(?!</a>).)*?<span>(Code|Data|Homepage)</span>\s*</a>',
                    rows[0],
                    re.DOTALL,
                )
                self.assertEqual(resource_links, links)

    def test_main_navigation_uses_the_merged_publications_page(self):
        for page_name in PAGES:
            content = (ROOT / page_name).read_text(encoding="utf-8")
            navigation = re.search(r'<nav class="main-nav"[^>]*>(.*?)</nav>', content, re.DOTALL)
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
        styles = (ROOT / "styles.css").read_text(encoding="utf-8")
        self.assertIn("assets/cbio-lab-logo.png", styles)
        for page_name in PAGES:
            content = (ROOT / page_name).read_text(encoding="utf-8")
            self.assertIn("assets/cbio-lab-favicon.png", content, page_name)

    def test_news_and_media_page_includes_all_three_stories(self):
        news = (ROOT / "news.html").read_text(encoding="utf-8")
        cards = re.findall(r'<article\b[^>]*>.*?</article>', news, re.DOTALL)
        self.assertEqual(len(cards), 3)
        self.assertIn("Painting the Missing Genes", cards[0])
        self.assertIn('href="https://communities.springernature.com/posts/', cards[0])
        self.assertIn('id="evo-2"', cards[1])
        self.assertIn('src="assets/evo2-bilibili-cover.jpg"', cards[1])
        self.assertIn('href="media-talk.html"', cards[1])
        self.assertIn('id="lab-update"', cards[2])
        self.assertIn("CBIO Lab is taking shape", cards[2])

    def test_news_and_media_is_the_single_navigation_entry(self):
        for page_name in PAGES:
            content = (ROOT / page_name).read_text(encoding="utf-8")
            for label in ("Main navigation", "Explore"):
                navigation = re.search(rf'<nav[^>]*aria-label="{label}"[^>]*>(.*?)</nav>', content, re.DOTALL)
                self.assertIsNotNone(navigation, page_name)
                self.assertEqual(navigation.group(1).count('href="news.html">News &amp; Media</a>'), 1, page_name)
                self.assertNotIn('href="media.html"', navigation.group(1), page_name)

    def test_old_media_url_and_video_back_link_target_the_video_card(self):
        legacy = (ROOT / "media.html").read_text(encoding="utf-8")
        detail = (ROOT / "media-talk.html").read_text(encoding="utf-8")
        self.assertRegex(legacy, r'<meta\s+http-equiv="refresh"\s+content="0;\s*url=news\.html#evo-2">')
        self.assertIn('href="news.html#evo-2"', legacy)
        self.assertIn('class="media-back" href="news.html#evo-2"', detail)

    def test_media_talk_embeds_the_requested_bilibili_video(self):
        detail = (ROOT / "media-talk.html").read_text(encoding="utf-8")
        self.assertIn('class="video-frame"', detail)
        self.assertIn("bvid=BV1b6b66uEZM", detail)
        self.assertIn("Evo 2: Genome Modeling and Design across the Tree of Life", detail)

    def test_pages_use_the_shared_footer(self):
        for page_name in PAGES:
            content = (ROOT / page_name).read_text(encoding="utf-8")
            self.assertIn('class="site-footer"', content, page_name)
            self.assertIn('class="footer-links"', content, page_name)
            self.assertIn('src="assets/cbio-lab-logo.png"', content, page_name)


if __name__ == "__main__":
    unittest.main()
