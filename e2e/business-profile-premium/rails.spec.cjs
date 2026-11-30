const {test,expect}=require('@playwright/test');
const fs=require('node:fs'),path=require('node:path');
const {setup,open:openProfile,settled,metrics,review}=require('./browser-support.cjs');
// Geometry/navigation does not depend on decoding every photo or video.
const open=(p,base,query='')=>openProfile(p,base,query,undefined,{waitForMedia:false});
const snapshot=require('./fixtures/restaurant.json');
const groups=snapshot.catalogPreloadData.catalogGroupsTree;
const records=[];
const tabs=[['Menú','productos'],['Publicaciones','publicaciones'],['Reseñas','reseñas'],['Servicios','negocio'],['Inicio','inicio']];
const nav=p=>p.getByRole('navigation',{name:'Contenido del negocio'});
async function bounds(rail){return rail.evaluate(e=>{
 const a=e.querySelector(':scope > [aria-pressed="true"]'),r=e.getBoundingClientRect(),i=a?.getBoundingClientRect();
 return {selected:a?.textContent.trim(),left:r.left+e.clientLeft,right:r.left+e.clientLeft+e.clientWidth,itemLeft:i?.left,itemRight:i?.right,scrollLeft:e.scrollLeft,scrollY,overflow:document.documentElement.scrollWidth>innerWidth};
});}
async function visible(rail){
 await expect.poll(async()=>{const m=await bounds(rail);return !!m.selected&&m.itemLeft>=m.left-1&&m.itemRight<=m.right+1;}).toBe(true);
 const m=await bounds(rail);expect(m.overflow).toBe(false);return m;
}
async function active(p,label){const b=nav(p).getByRole('button',{name:label,exact:true});await expect(b).toHaveAttribute('aria-pressed','true');return visible(nav(p));}
async function shot(p,name){await settled(p);await nav(p).evaluate(e=>window.scrollTo(0,window.scrollY+e.getBoundingClientRect().top-100));await p.screenshot({path:path.join(review,name+'.png')});}
async function run(browser,width,name,fn){
 const env=await setup(browser,width);
 try{const details=await fn(env);expect(env.log.errors).toEqual([]);records.push({name,width,status:'PASS',details,log:env.log});}
 catch(error){records.push({name,width,status:'FAIL',error:error.stack,log:env.log});await env.p.screenshot({path:path.join(review,`failed-${name}-${width}.png`)}).catch(()=>{});throw error;}
 finally{await env.context.close();}
}
test.afterAll(()=>fs.writeFileSync(path.join(review,process.env.PROFILE_PARALLEL_RESULTS?'rail-results-'+process.pid+'.json':'rail-results.json'),JSON.stringify(records,null,2)+'\n'));
for(const width of [320,360,390,430,768,769,1440,1920]){
 test(`pestañas ${width}: pulsación, estado interno, historial y tres recorridos`,async({browser})=>run(browser,width,'tabs',async({p,base})=>{
  await open(p,base,'?tab=productos');
  await p.evaluate(()=>window.scrollTo(0,200));const checks=[];
  for(let round=0;round<3;round++)for(const [label,param] of tabs){
   const y=await p.evaluate(()=>scrollY);
   await nav(p).getByRole('button',{name:label,exact:true}).click();
   await expect(p).toHaveURL(new RegExp('tab='+encodeURIComponent(param),'i'));
   const m=await active(p,label);expect(m.scrollY).toBe(y);checks.push({round,...m});
  }
  // Existing identity CTA changes state without clicking a tab or focusing it.
  const y=await p.evaluate(()=>scrollY);
  await p.getByRole('region',{name:'Presentación del negocio'}).getByRole('button',{name:'Ver menú',exact:true}).evaluate(e=>e.click());
  await expect(p).toHaveURL(/tab=productos/);checks.push({internalCTA:await active(p,'Menú')});expect(await p.evaluate(()=>scrollY)).toBe(y);
  await nav(p).getByRole('button',{name:'Publicaciones',exact:true}).click();await active(p,'Publicaciones');await expect(p).toHaveURL(/tab=publicaciones/);
  await nav(p).getByRole('button',{name:'Reseñas',exact:true}).click();await active(p,'Reseñas');await expect(p).toHaveURL(/tab=rese%C3%B1as/i);
  await p.goBack({waitUntil:"domcontentloaded"});checks.push({back:await active(p,'Publicaciones')});
  await p.goForward({waitUntil:"domcontentloaded"});checks.push({forward:await active(p,'Reseñas')});
  await shot(p,`refined-${width}-reviews`);
  await nav(p).getByRole('button',{name:'Publicaciones',exact:true}).click();await active(p,'Publicaciones');await shot(p,`refined-${width}-publications`);
  return checks;
 }));
 test(`enlaces profundos ${width}: pestañas y grupos con 19 productos`,async({browser})=>run(browser,width,'deep-links',async({p,base})=>{
  const checks=[];
  for(const [label,param] of tabs){await open(p,base,'?tab='+encodeURIComponent(param));checks.push({deep:await active(p,label)});}
  for(const generic of [false,true])for(const group of groups){
   await open(p,base,'?tab=productos&group='+group.slug+(generic?'&reviewGeneric=1':''));
   const rail=generic?p.getByTestId('catalog-groups-public-view').locator('section > div').first():p.getByTestId('restaurant-group-nav').locator('div > div').first();
   await expect(rail.getByRole('button',{name:group.nombre,exact:true})).toHaveAttribute('aria-pressed','true');
   const m=await visible(rail),inventory=(await metrics(p)).products.map(u=>u.split('?')[0]);
   expect(new Set(inventory).size).toBe(19);expect(new Set(inventory)).toEqual(new Set(snapshot.productos.map(x=>'/producto/'+x.slug)));
   checks.push({generic,group:group.slug,inventory:inventory.length,...m});
   if(group===groups.at(-1)&&!generic)await shot(p,`refined-${width}-deep-group`);
  }
  return checks;
 }));
}
test('resize, desplazamiento manual, teclado, foco y movimiento reducido',async({browser})=>run(browser,1440,'resize-and-input',async({p,base})=>{
 await open(p,base,'?tab='+encodeURIComponent('reseñas'));
 const checks=[];
 for(const reducedMotion of ['no-preference','reduce']){
  await p.emulateMedia({reducedMotion});
  for(const width of [320,360,390,430,768,769,1440,1920,360]){
   await p.setViewportSize({width,height:900});checks.push({reducedMotion,width,...await active(p,'Reseñas')});
  }
 }
 const neighbour=nav(p).getByRole('button',{name:'Menú',exact:true});
 await neighbour.evaluate(e=>e.style.paddingInline='60px');checks.push({neighbourResize:await active(p,'Reseñas')});
 await neighbour.evaluate(e=>e.style.paddingInline='');await active(p,'Reseñas');
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await nav(p).evaluate(e=>{e.scrollLeft=0;});const manual=await bounds(nav(p));await p.waitForTimeout(500);expect((await bounds(nav(p))).scrollLeft).toBe(manual.scrollLeft);
 const inicio=nav(p).getByRole('button',{name:'Inicio',exact:true});await inicio.focus();await p.keyboard.press('Enter');await active(p,'Inicio');await expect(p).toHaveURL(/tab=inicio/);await expect(inicio).toBeFocused();
 await p.keyboard.press('Tab');await p.keyboard.press('Enter');await active(p,'Menú');
 const groupNav=p.getByTestId('restaurant-group-nav'),last=groups.at(-1);
 await groupNav.getByRole('button',{name:last.nombre,exact:true}).click();
 const rail=groupNav.locator('div > div').first();await visible(rail);
 for(const width of [1440,390,360,430,768]){await p.setViewportSize({width,height:900});checks.push({groupResize:width,...await visible(rail)});}
 return {checks,manualScrollingPreserved:true,keyboardFocusPreserved:true};
}));

for(const width of [320,390,769,1920])test(`subgrupos sintéticos y section ${width}`,async({browser})=>run(browser,width,'subgroups-and-sections',async({p,base,context})=>{
 const checks=[];
 for(const generic of [false,true]){
  await context.addCookies([{name:'profile-review-subgroups',value:'1',url:base},{name:'profile-review-generic',value:generic?'1':'0',url:base}]);
  const query='?tab=productos&reviewSubgroups=1'+(generic?'&reviewGeneric=1':'');
  await open(p,base,query+'&group=subgrupo-6');
  const last=p.getByRole('button',{name:'Subgrupo sintético 7',exact:true});
  await expect(last).toHaveAttribute('aria-pressed','true');checks.push({synthetic:true,generic,deep:await visible(last.locator('..'))});
  await last.scrollIntoViewIfNeeded();
  const y=await p.evaluate(()=>scrollY);
  await p.getByRole('button',{name:'Subgrupo sintético 1',exact:true}).click();
  await expect(p).toHaveURL(/group=subgrupo-0/);expect(await p.evaluate(()=>scrollY)).toBe(y);
  checks.push({click:await visible(last.locator('..'))});
  await p.evaluate(()=>{const u=new URL(location.href);u.searchParams.set('group','subgrupo-6');history.pushState(null,'',u)});
  await expect(last).toHaveAttribute('aria-pressed','true');checks.push({externalSelection:await visible(last.locator('..'))});
  await p.goBack({waitUntil:"domcontentloaded"});await expect(p.getByRole('button',{name:'Subgrupo sintético 1',exact:true})).toHaveAttribute('aria-pressed','true');
  await p.goForward({waitUntil:"domcontentloaded"});await expect(last).toHaveAttribute('aria-pressed','true');await visible(last.locator('..'));
 }
 await context.clearCookies({name:/profile-review-/});
 await open(p,base,'?tab=productos');
 await p.locator('[data-profile-filter] > summary').click();
 const chip=p.locator('[data-testid^="catalog-section-chip-"]').last();
 const section=(await chip.getAttribute('data-testid')).replace('catalog-section-chip-','');
 await open(p,base,'?tab=productos&group='+groups.at(-1).slug+'&section='+section);
 const rail=p.locator('[data-profile-section-rail]');checks.push({sectionDeep:await visible(rail)});
 await expect(p.getByTestId('catalog-section-chip-'+section)).toHaveAttribute('aria-pressed','true');
 await rail.scrollIntoViewIfNeeded();const y=await p.evaluate(()=>scrollY);
 const first=rail.getByRole('button').nth(1);await first.click();checks.push({sectionClick:await visible(rail)});expect(await p.evaluate(()=>scrollY)).toBe(y);
 await p.evaluate(section=>{const u=new URL(location.href);u.searchParams.set('section',section);history.pushState(null,'',u)},section);
 await expect(p.getByTestId('catalog-section-chip-'+section)).toHaveAttribute('aria-pressed','true');checks.push({sectionExternal:await visible(rail)});
 await p.goBack({waitUntil:"domcontentloaded"});await expect(first).toHaveAttribute('aria-pressed','true');await visible(rail);
 await p.goForward({waitUntil:"domcontentloaded"});await expect(p.getByTestId('catalog-section-chip-'+section)).toHaveAttribute('aria-pressed','true');await visible(rail);
 return checks;
}));
