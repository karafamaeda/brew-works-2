import asyncio,json,sys,pathlib
URL=pathlib.Path(sys.argv[2] if len(sys.argv)>2 else 'bw1/index.html').resolve().as_uri()
from playwright.async_api import async_playwright
async def main():
    total=int(sys.argv[1]);chunk=3;state=None;h=0;allm=[]
    async with async_playwright() as p:
        while h<total:
            b=await p.chromium.launch();pg=await b.new_page(viewport={'width':390,'height':800})
            await pg.goto(URL);await pg.wait_for_timeout(200)
            if state:
                await pg.evaluate("s=>__game.importState(s)",state)
            for i in range(chunk):
                r=json.loads(await pg.evaluate("JSON.stringify(__game.simulate(1))"));h+=1
                for m in r['marks']:
                    if not any(x[0]==m[0] for x in allm): allm.append([m[0],(h-1)*60+m[1]])
                print(h,"h st",r["stage"],"coins %.2e"%r["coins"],await pg.evaluate("JSON.stringify([Math.floor(__game.S.rep),__game.S.medals,Math.floor(__game.S.farm),__game.S.strains,__game.S.award])"),flush=True)
                if h>=total:break
            state=await pg.evaluate("JSON.stringify({S:__game.S,R:__game.R})")
            await b.close()
    print([f'{m[0]}@{m[1]//60}h{m[1]%60:02d}' for m in allm])
asyncio.run(main())
