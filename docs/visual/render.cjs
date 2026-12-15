const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();const dir=process.argv[2];
for(const f of process.argv.slice(3)){const svg=fs.readFileSync(path.join(dir,f),'utf8');
const m=svg.match(/width="(\d+)" height="(\d+)"/);const p=await b.newPage({viewport:{width:+m[1],height:+m[2]},deviceScaleFactor:2});
await p.setContent('<html><body style="margin:0">'+svg+'</body></html>');await p.screenshot({path:path.join(dir,f.replace('.svg','.png'))});await p.close();}
await b.close();})();
