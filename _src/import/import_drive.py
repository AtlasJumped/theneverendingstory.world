"""Turn story files downloaded from Drive into reader pages, then rebuild stories.json.

Usage (from _src/import):  python3 import_drive.py
Inbox layout: inbox/<world>/<exact Drive title>   (the nightly routine downloads new or changed files there)
Writes _src/<world>/NNN.md, appends to state.json, writes report.json (imported, held, warnings), runs build.py.
A page is HELD (not written) if it trips the screen: names, contact details, links or internal words
that must never reach the site. Held pages are listed in report.json for a person to look at.
"""
import json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.dirname(HERE)
CFG = json.load(open(os.path.join(HERE, 'sources.json')))
STATE_F = os.path.join(HERE, 'state.json')
state = json.load(open(STATE_F)) if os.path.exists(STATE_F) else {}

HOLD = [r'@[A-Za-z0-9-]+\.', r'https?://', r'www\.', r'\bmodel=', r'\bnothing published\b']
# Private words (people, places, internal names) are never kept in this public repo.
# The routine writes them one per line to screen.local.txt (git-ignored) before running.
_LOCAL = os.path.join(HERE, 'screen.local.txt')
if os.path.exists(_LOCAL):
    HOLD += [r'\b' + re.escape(w.strip()) + r'\b' for w in open(_LOCAL) if w.strip()]
WARN = [r'\bfounder\b', r'\bVirgil', r'\bDante\b']

def norm(t):
    t = t.replace('\r\n', '\n').replace('\r', '\n').replace('﻿', '')
    return re.sub(r'\n{3,}', '\n\n', t).strip()

def paras(body):
    return [re.sub(r'\s*\n\s*', ' ', p).strip() for p in norm(body).split('\n\n') if p.strip()]

def cut_trailer(lines):
    out = []
    for l in lines:
        if l.strip() == '---' or re.match(r'^##\s', l): break
        out.append(l)
    return '\n'.join(out)

def muse_continuation(text, m, src):
    if src.get('require_header') and src['require_header'] not in text[:1500]: return []
    L = norm(text).split('\n')
    title = next((re.sub(r'^##\s*', '', l).strip().strip('"“”') for l in L[:6] if l.startswith('## ')), None)
    start = next(i for i, l in enumerate(L) if l.strip() == '---') + 1
    return [dict(num=int(m.group(1)), date=m.group(2), title=title, body=cut_trailer(L[start:]))]

def claude_scene(text, m, src):
    L = norm(text).split('\n')
    h = re.search(r'Scene\s+\d+\s*:\s*(.+)$', L[0]); title = h.group(1).strip() if h else L[0].lstrip('# ')
    start = next(i for i, l in enumerate(L) if l.strip() == '---') + 1
    return [dict(num=int(m.group(1)), date=m.group(2), title=title, body=cut_trailer(L[start:]))]

def chaptered_doc(text, m, src):
    parts = re.split(r'(?m)^Chapter\s+(\d+)\s*:\s*(.+)$', norm(text))
    return [dict(num=int(parts[i]), date=m.group(1), title=parts[i + 1].strip(), body=parts[i + 2])
            for i in range(1, len(parts) - 2, 3)]

PARSERS = dict(muse_continuation=muse_continuation, claude_scene=claude_scene, chaptered_doc=chaptered_doc)
report = dict(imported=[], held=[], warnings=[], skipped=[])
for src in CFG['sources']:
    w = src['world']; inbox = os.path.join(HERE, 'inbox', w)
    if not os.path.isdir(inbox): continue
    rx = re.compile(src['title_regex'])
    for name in sorted(os.listdir(inbox)):
        m = rx.match(name)
        if not m: report['skipped'].append(f'{w}/{name}: name does not match'); continue
        pages = PARSERS[src['parser']](open(os.path.join(inbox, name), encoding='utf-8').read(), m, src)
        if not pages: report['skipped'].append(f'{w}/{name}: not this world'); continue
        good = []
        for p in pages:
            ps = paras(p['body']); flat = p['title'] + '\n' + '\n'.join(ps)
            bad = [r for r in HOLD if re.search(r, flat, re.I)]
            if not p['title'] or len(ps) < 3 or bad:
                report['held'].append(dict(world=w, num=p['num'], title=p['title'], why=bad or ['too short or no title'])); continue
            for r in WARN:
                if re.search(r, flat, re.I): report['warnings'].append(dict(world=w, num=p['num'], title=p['title'], word=r))
            good.append((p, ps))
        if src.get('replace_world') and good:
            for f in os.listdir(os.path.join(SRC, w)):
                if f.endswith('.md'): os.remove(os.path.join(SRC, w, f))
        for p, ps in good:
            fn = os.path.join(SRC, w, '%03d.md' % p['num'])
            for old in ('%02d.md' % p['num'], '%d.md' % p['num']):
                op = os.path.join(SRC, w, old)
                if old != os.path.basename(fn) and os.path.exists(op): os.remove(op)
            with open(fn, 'w', encoding='utf-8') as o:
                o.write('# %s\ndate: %s\nnum: %d\nby: %s\n\n%s\n' % (p['title'], p['date'], p['num'], src['by'], '\n\n'.join(ps)))
            report['imported'].append(dict(world=w, num=p['num'], title=p['title']))
        state[f'{w}/{name}'] = dict(pages=[p['num'] for p, _ in good])
json.dump(state, open(STATE_F, 'w'), indent=1, ensure_ascii=False)
json.dump(report, open(os.path.join(HERE, 'report.json'), 'w'), indent=1, ensure_ascii=False)
print(json.dumps({k: len(v) for k, v in report.items()}))
subprocess.run([sys.executable, 'build.py'], cwd=SRC, check=True)
