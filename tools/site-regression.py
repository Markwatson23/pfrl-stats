"""Compare two copies of the Stats Centre page by page.
Usage: python3 tools/site-regression.py http://localhost:8701/ http://localhost:8702/
Needs: pip install playwright && playwright install chromium (or set CHROME=/path/to/chrome).
"""
import asyncio, sys, json, os, difflib
from playwright.async_api import async_playwright
args = [a for a in sys.argv[1:] if not a.startswith('--')]
A, B = (args[0], args[1]) if len(args) > 1 else ('http://localhost:8701/', 'http://localhost:8702/')
async def run():
    async with async_playwright() as p:
        br = await p.chromium.launch(**({'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}), args=['--no-sandbox'])
        async def ctx():
            c = await br.new_context(service_workers='block'); pg = await c.new_page(); errs=[]
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type=='error' and errs.append(m.text))
            return pg, errs
        pa, ea = await ctx(); pb, eb = await ctx()
        await pa.goto(A + 'index.html'); await pb.goto(B + 'index.html')
        await pa.wait_for_timeout(800)
        # crawl hash routes from version A
        seen, queue = set(), ['#mypaddock', '#section/championship', '#rankings/12', '#leaderboard', '#overtaking/12']
        diffs, checked, details = [], 0, {}
        while queue and checked < 400:
            h = queue.pop(0)
            if h in seen: continue
            seen.add(h)
            texts = []
            for pg in (pa, pb):
                await pg.evaluate(f"location.hash={json.dumps(h)}"); await pg.wait_for_timeout(120)
                texts.append(await pg.evaluate("document.body.innerText"))
            checked += 1
            if texts[0] != texts[1]:
                diffs.append(h)
                changed = [l for l in difflib.unified_diff(texts[0].splitlines(), texts[1].splitlines(), lineterm='', n=0) if l[:1] in '+-' and l[:3] not in ('+++', '---')]
                details[h] = changed[:12]
            for link in await pa.evaluate("[...document.querySelectorAll('a[href^=\"#\"]')].map(a=>a.getAttribute('href'))"):
                if link not in seen and len(seen) + len(queue) < 600: queue.append(link)
        # selector filters on the championship page
        for s in ['all','10','11','12']:
            t=[]
            for pg in (pa,pb):
                await pg.evaluate("location.hash='#section/championship'"); await pg.wait_for_timeout(100)
                await pg.select_option('#season', s); await pg.wait_for_timeout(150)
                t.append(await pg.evaluate("document.body.innerText"))
            checked+=1
            if t[0]!=t[1]: diffs.append('season filter '+s)
        print(json.dumps({'routes_checked': checked, 'differences': len(diffs), 'errors_old': ea[:5], 'errors_new': eb[:5]}, indent=1))
        if '--details' in sys.argv:
            for h in diffs: print('\n## ' + h + '\n' + '\n'.join(details.get(h, [])))
        await br.close()
        sys.exit(1 if diffs or eb else 0)
asyncio.run(run())
