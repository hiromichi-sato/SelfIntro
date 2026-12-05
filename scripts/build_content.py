"""Regenerate static pages from public photos and bilingual achievement data."""
from pathlib import Path
from html import escape
from urllib.parse import quote
import json
import re

ROOT = Path(__file__).resolve().parents[1]
EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif'}


def build():
    photos = sorted(p for p in (ROOT / 'assets/ship').iterdir()
                    if p.is_file() and p.suffix.lower() in EXTENSIONS)
    for language, directory, prefix in [('ja', ROOT, './'), ('en', ROOT / 'en', '../')]:
        page = directory / 'research.html'
        text = page.read_text(encoding='utf-8')
        figures = []
        for photo in photos:
            url = prefix + 'assets/ship/' + quote(photo.name)
            alt = '船上観測の写真を拡大' if language == 'ja' else 'Enlarge field observation photo'
            figures.append(f'          <figure><a href="{url}"><img src="{url}" alt="{alt}" loading="lazy" decoding="async"></a></figure>')
        pattern = r'(<div id="ship-gallery"[^>]*>).*?(</div>)'
        text, count = re.subn(pattern, lambda m: m[1] + '\n' + '\n'.join(figures) + '\n        ' + m[2], text, flags=re.S)
        if count != 1:
            raise ValueError(f'Gallery missing in {page}')
        page.write_text(text, encoding='utf-8')

        data = json.loads((ROOT / 'content' / f'achievements.{language}.json').read_text(encoding='utf-8'))
        timelines = []
        for category in ('research', 'outreach'):
            items = []
            for item in data[category]:
                items.append('          <li>\n            <span class="year">' + escape(item['date']) + '</span>\n            <div>\n              <h3>' + item['title'] + '</h3>\n              ' + item['body_html'] + '\n            </div>\n          </li>')
            timelines.append('<ol class="timeline">\n' + '\n'.join(items) + '\n        </ol>')
        page = directory / 'achievements.html'
        text = page.read_text(encoding='utf-8')
        if len(re.findall(r'<ol class="timeline">.*?</ol>', text, re.S)) != 2:
            raise ValueError(f'Timelines missing in {page}')
        iterator = iter(timelines)
        text = re.sub(r'<ol class="timeline">.*?</ol>', lambda m: next(iterator), text, flags=re.S)
        page.write_text(text, encoding='utf-8')


if __name__ == '__main__':
    build()
