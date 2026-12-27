"""Refresh the official public event listing, keeping historical and manually verified rewards."""
import json,re
from datetime import datetime,date
from zoneinfo import ZoneInfo
from pathlib import Path
from html.parser import HTMLParser
from urllib.request import Request,urlopen
from urllib.parse import urljoin,urlsplit
BASE='https://www.tw.maplestar.io/zh-tw/news/events'
FILE=Path(__file__).with_name('events.json')
PATH=re.compile(r'^/(?:zh-tw/)?news/events/([0-9a-f-]{36})/?$',re.I)
DATE=re.compile(r'^20\d{2}\.\d{2}\.\d{2}$')
def normalize_date(text):
    text=text.strip()
    if not DATE.fullmatch(text):return None
    return date.fromisoformat(text.replace('.','-')).isoformat()
def event_id(url):
    m=PATH.fullmatch(urlsplit(url).path)
    return m.group(1).lower() if m else None
class Listing(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.current=None;self.records=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='a' and event_id(a.get('href','')):
            url=urljoin(BASE,a['href'])
            if urlsplit(url).hostname not in {'www.tw.maplestar.io','tw.maplestar.io','maplestar.io','www.maplestar.io'}:return
            self.current={'url':url,'parts':[],'alt':''}
        elif tag=='img' and self.current:self.current['alt']=a.get('alt','').strip()
    def handle_data(self,data):
        if self.current and data.strip():self.current['parts'].append(data.strip())
    def handle_endtag(self,tag):
        if tag!='a' or not self.current:return
        c=self.current;self.current=None
        dates=[d for p in c['parts'] if (d:=normalize_date(p))]
        if not c['alt'] or len(dates) not in (1,2) or (len(dates)==2 and dates[1]<dates[0]) or '~' not in c['parts']:return
        self.records.append(dict(id=event_id(c['url']),title=c['alt'],start=dates[0],end=dates[1] if len(dates)==2 else None,url=c['url'],kind='official_event',listed=True))
def parse_listing(html):
    p=Listing();p.feed(html)
    if not p.records:raise RuntimeError('No valid event cards in official listing; retain existing data')
    return list({r['id']:r for r in p.records}.values())
def merge(old,found,today):
    records={e.get('id') or event_id(e['url']) or e['url']:e.copy() for e in old['events']}
    for e in records.values():
        if e.get('kind','official_event')=='official_event':e['listed']=False
    for e in found:
        key=e['id'];records[key]={**records.get(key,{}),**e}
    return {**old,'status':'verified','updated_at':today,'source':BASE,'events':list(records.values())}
class UpdateLinks(HTMLParser):
    def __init__(self):
        super().__init__();self.links=[]
    def handle_starttag(self,tag,attrs):
        if tag!='a':return
        href=dict(attrs).get('href','')
        u=urlsplit(urljoin('https://maplestar.io/zh-tw',href))
        if u.scheme=='https' and u.hostname in {'maplestar.io','www.maplestar.io','www.tw.maplestar.io','tw.maplestar.io'} and re.fullmatch(r'/zh-tw/update-\d{4}/?',u.path):
            self.links.append('https://maplestar.io'+u.path.rstrip('/'))
def check_update_source(result):
    try:
        req=Request('https://maplestar.io/zh-tw',headers={'User-Agent':'MapleStarHousekeeper/1.0 (public event listing; daily)'})
        with urlopen(req,timeout=30) as response:
            html=response.read(3_000_000).decode('utf-8')
        parser=UpdateLinks();parser.feed(html)
        result['reward_source_check']='needs_review' if any(x!=result.get('reward_source') for x in parser.links) else 'same_link' if parser.links else 'not_detected'
    except Exception:
        result['reward_source_check']='unavailable'
def main():
    old=json.loads(FILE.read_text())
    req=Request(BASE,headers={'User-Agent':'MapleStarHousekeeper/1.0 (public event listing; daily)'})
    with urlopen(req,timeout=30) as response:
        if response.status!=200:raise RuntimeError('Official listing unavailable')
        html=response.read(2_000_000).decode('utf-8')
    today=datetime.now(ZoneInfo('Asia/Taipei')).date().isoformat()
    result=merge(old,parse_listing(html),today)
    check_update_source(result)
    FILE.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print('Updated official listing; preserved verified reward records.')
if __name__=='__main__':main()
