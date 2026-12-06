#!/usr/bin/env python3
"""Check built theme resources, navigation, CSS dependencies, and both feeds.

Run after `bundle exec jekyll build`. No third-party Python packages required.
Old article image hosts are outside this local resource check.
"""
import argparse
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import unquote, urljoin, urlsplit
import xml.etree.ElementTree as ET

class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.resources, self.navigation = [], []
        self.in_navigation = False
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'nav':
            self.in_navigation = True
        if tag == 'script' and a.get('src'):
            self.resources.append(a['src'])
        if tag == 'link' and 'stylesheet' in a.get('rel', '').split():
            self.resources.append(a['href'])
        if tag == 'a' and self.in_navigation:
            self.navigation.append(a.get('href', ''))

    def handle_endtag(self, tag):
        if tag == 'nav':
            self.in_navigation = False


def check(site, baseurl):
    origin = 'https://dustincys.github.io'
    errors = set()
    checked = set()

    def target(url, context):
        absolute = urlsplit(urljoin(origin + context, url))
        if absolute.netloc != 'dustincys.github.io':
            return None
        path = unquote(absolute.path)
        if baseurl and not (path == baseurl or path.startswith(baseurl + '/')):
            # The portal intentionally serves the favicon and two shared fonts.
            if path == '/favicon.ico' or path.startswith('/fontmin/'):
                return None
            errors.add(f'Escapes baseurl: {context} -> {url}')
            return None
        path = path[len(baseurl):].lstrip('/')
        result = site / path
        if result.is_dir():
            result /= 'index.html'
        if not result.is_file():
            errors.add(f'Missing: {context} -> {url}')
        checked.add(absolute.path)
        return result

    pages = list(site.rglob('*.html'))
    for page in pages:
        context = baseurl + '/' + page.relative_to(site).as_posix()
        parsed = Page(page.read_text())
        for url in parsed.resources + parsed.navigation:
            target(url, context)
        # The core libraries must each load once, even on the carousel homepage.
        for asset in ['/assets/js/radio-player.js', '/assets/css/radio-player.css']:
            if sum(asset in url for url in parsed.resources) > 1:
                errors.add(f'Duplicate player asset: {context} -> {asset}')
        jquery = [url for url in parsed.resources if '/jquery-latest.min.js' in url]
        if parsed.navigation and len(jquery) != 1:
            errors.add(f'Expected one jQuery instance: {context}')
    for css in site.rglob('*.css'):
        context = baseurl + '/' + css.relative_to(site).as_posix()
        for url in re.findall(r'url\(\s*[\'\"]?([^\)\'\"\s]+)', css.read_text()):
            if '/fontmin/' in url and urlsplit(url).netloc:
                errors.add(f'Shared font crosses origins and may redirect: {context} -> {url}')
            if not url.startswith('data:'):
                target(url, context)
    for filename in ['feed.xml', 'feed/index.html']:
        feed = site / filename
        if not feed.exists():
            errors.add(f'Missing feed: {filename}')
            continue
        try:
            ET.parse(feed)
        except ET.ParseError as exc:
            errors.add(f'Invalid XML: {filename}: {exc}')
    for private in ['scripts', 'notes', 'site', 'Gemfile', 'Gemfile.lock', 'README.md']:
        if (site / private).exists():
            errors.add(f'Maintenance file published: {private}')
    if errors:
        raise SystemExit('\n'.join(sorted(errors)))
    print(f'PASS: {len(pages)} HTML pages; {len(checked)} local targets; CSS dependencies; Atom + legacy RSS')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('site', nargs='?', type=Path, default=Path('_site'))
    parser.add_argument('--baseurl', default='/cn')
    args = parser.parse_args()
    check(args.site.resolve(), args.baseurl.rstrip('/'))
