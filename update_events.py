"""Conservative scraper: retain previous snapshot if source cannot be parsed."""
import json,re,sys
from datetime import datetime,date
from zoneinfo import ZoneInfo
from pathlib import Path
from urllib.parse import urljoin,urlparse
from playwright.sync_api import sync_playwright
BASE='https://tw.maplestar.io/news/events'
FILE=Path(__file__).with_name('events.json')
DATE=r'(20\d{2})\s*[年/.-]\s*(\d{1,2})\s*[月/.-]\s*(\d{1,2})日?'
RANGE=re.compile(DATE+r'\s*(?:\d{1,2}:\d{2})?\s*(?:至|到|~|～|–|—|-)\s*'+DATE)
def dates(text):
    for line in text.splitlines():
        if not re.search(r'活動(?:日期|時間|期間)|event period',line,re.I): continue
        m=RANGE.search(line)
        if m:
            try:
                a,b=date(*map(int,m.groups()[:3])),date(*map(int,m.groups()[3:]));
                if a<=b:return a.isoformat(),b.isoformat()
            except ValueError:pass
    return None

def main():
    old=json.loads(FILE.read_text()); found=[]; failures=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True); page=browser.new_page(locale='zh-TW')
        page.goto(BASE,wait_until='domcontentloaded',timeout=60000);page.wait_for_timeout(3000)
        for _ in range(4):
            page.evaluate('window.scrollTo(0,document.body.scrollHeight)');page.wait_for_timeout(700)
        links=page.locator('a[href]').evaluate_all('(els)=>els.map(a=>({url:a.href,title:a.innerText.trim()}))')
        links={x['url'].split('?')[0].split('#')[0]:x['title'] for x in links if urlparse(x['url']).netloc=='tw.maplestar.io' and re.fullmatch(r'/news/events/[0-9a-fA-F-]{36}/?',urlparse(x['url']).path)}
        if not links:raise RuntimeError('No official event links found; previous data retained')
        for url,label in links.items():
            try:
                response=page.goto(url,wait_until='domcontentloaded',timeout=45000);page.wait_for_timeout(1200)
                if not response or response.status>=400:raise ValueError('HTTP failure')
                text=page.locator('body').inner_text(); period=dates(text)
                if not period:raise ValueError('No explicit full-year activity date range')
                h=page.locator('h1');title=h.first.inner_text().strip() if h.count() else label
                if not title or len(title)>200:raise ValueError('Missing title')
                found.append(dict(title=title,start=period[0],end=period[1],url=url))
            except Exception as e:failures.append(f'{url}: {e}')
        browser.close()
    if not found:raise RuntimeError('No verified date ranges; previous data retained')
    merged={e['url'].rstrip('/'):e for e in old['events']};merged.update({e['url'].rstrip('/'):e for e in found})
    result=dict(status='partial' if failures else 'verified',updated_at=datetime.now(ZoneInfo('Asia/Taipei')).date().isoformat(),events=list(merged.values()))
    FILE.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print('\n'.join(failures));print(f'Parsed {len(found)} events; {len(failures)} unparsed.')
if __name__=='__main__':main()
