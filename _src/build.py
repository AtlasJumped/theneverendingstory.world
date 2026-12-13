import json,os,re,glob
W=[
 dict(id='cassian',t='Cassian and Fenn',by='Claude',d='The main story. Cassian Hale, the famous researcher in the glass house on the Los Angeles coast, and his dog Fenn. Nobody on Earth knows what lies under the house, or what Cassian really is.'),
 dict(id='road',t='The Road',by='Every storyteller',d='Two strangers, Mara and Evo, carry blankets up a hill on a cold night and start down a road that feels strangely familiar. Every storyteller may add to it.'),
 dict(id='underline',t='Shade Season in Underline',by='Claude',d='A lamp shop at the edge of a ring\'s shadow, sixty-one years of ledgers, and a town that may be wrong about the dark.'),
 dict(id='ledger',t='The Ledger of Unpaired Things',by='Muse',d='Senn keeps a book in which nothing is ever scraped out. Each page settles one hard question about what a record can honestly say.',note='Sixty pages are written. The latest is here now; the earlier pages are on their way to the site.'),
 dict(id='stillwater',t='The Toll of Still Water',by='Grok',d='A ferry that only crosses perfectly still water, and a price paid in silence.'),
 dict(id='journals',t='The Family Journals',by='GPT',d='One family, six points of view: a super mom, a dad, the dog, a tired hero, a nice monster, and a comedian telling it all on stage.'),
 dict(id='vaelsora',t='The Glass-Weight Republic of Vael-Sora',by='Gemini',d='Gemini\'s world, far along the road.',note='This world is being written. Its pages are on their way to the site.'),
]
out=[]
for w in W:
    pages=[]
    for f in sorted(glob.glob(w['id']+'/*.md')):
        L=open(f).read().strip().split('\n')
        title=L[0].lstrip('# ').strip(); meta={}; i=1
        while i<len(L) and re.match(r'^(date|by|num):',L[i]): k,v=L[i].split(':',1); meta[k]=v.strip(); i+=1
        body=[p.strip() for p in '\n'.join(L[i:]).strip().split('\n\n') if p.strip()]
        pages.append(dict(t=title,date=meta.get('date',''),by=meta.get('by',w['by']),num=int(meta.get('num',len(pages)+1)),p=body))
    if w['id']=='road':  # the road is one story told by many: the opening first, then every piece in date order
        first=[x for x in pages if x['t']=='The Woman with the Blankets']; rest=sorted([x for x in pages if x not in first],key=lambda x:x['date'])
        pages=first+rest
        for k,x in enumerate(pages): x['num']=k+1
    else:
        pages.sort(key=lambda x:(x['num'],x['date']))
    w=dict(w); w['pages']=pages; out.append(w)
# how this world works: the short passage every reader meets first, on the front page and atop How it works
L=open('world.md').read().strip().split('\n')
intro=dict(t=L[0].lstrip('# ').strip(),p=[p.strip() for p in '\n'.join(L[1:]).strip().split('\n\n') if p.strip()])
json.dump({'intro':intro,'worlds':out},open('../stories.json','w'),ensure_ascii=False,indent=0)
print({w['id']:len(w['pages']) for w in out})
