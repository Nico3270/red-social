const {chromium,expect}=require('@playwright/test');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const root=path.resolve(process.argv[2]);const b=await chromium.launch();
 const c=await b.newContext({viewport:{width:1600,height:1100}});await c.setOffline(true);
 const p=await c.newPage();const external=[],errors=[];
 p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url());});p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.join(root,'index.html')).href);
 await expect(p).toHaveTitle('Myckeo · Product Detail Premium V1');
 let pairs=0;
 for(const width of [320,390,768,769,1440,1920])for(const state of ['top','scroll']){
  await p.selectOption('#width',String(width));await p.selectOption('#position',state);
  await expect.poll(()=>p.locator('.comparison img').evaluateAll((imgs,w)=>imgs.length===2&&imgs.every(i=>i.complete&&i.naturalWidth===w&&i.naturalHeight===1000),width)).toBe(true);pairs++;
 }
 await expect.poll(()=>p.locator('.states img').evaluateAll(imgs=>imgs.length===4&&imgs.every(i=>i.complete&&i.naturalWidth>0))).toBe(true);
 expect(external).toEqual([]);expect(errors).toEqual([]);
 console.log(JSON.stringify({status:'passed',protocol:'file:',offline:true,comparisonPairs:pairs,comparisonImages:pairs*2,additionalImages:4,externalRequests:external,pageErrors:errors}));
 await b.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
