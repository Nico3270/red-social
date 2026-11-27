const {test,expect}=require('@playwright/test'),fs=require('node:fs'),path=require('node:path');
const {setup,open,settled,metrics,review}=require('./browser-support.cjs');
test('catalogo agrupado general: simulacion de presentacion, relaciones originales',async({browser})=>{
 const {context,p,base,log}=await setup(browser,390);
 try{await open(p,base,'?tab=productos&reviewGeneric=1');const catalog=p.getByTestId('catalog-groups-public-view');await expect(catalog).toBeVisible();await catalog.getByRole('button',{name:'Bebidas',exact:true}).click();await expect(p).toHaveURL(/group=bebidas/);await expect(catalog).toBeVisible();await expect(catalog.getByRole('button',{name:'Bebidas',exact:true})).toHaveAttribute('aria-pressed','true');await expect(p.locator('[data-profile-group-context]')).toContainText('Bebidas');const measure=await metrics(p);expect(measure.products.length).toBe(19);expect(measure.overflow).toBe(false);expect(log.errors).toEqual([]);await catalog.scrollIntoViewIfNeeded();await settled(p);await p.screenshot({path:path.join(review,'candidate-generic-groups-390.png')});fs.writeFileSync(path.join(review,'generic-result.json'),JSON.stringify({status:'PASS',syntheticPresentationMode:true,sourceData:'same frozen public sample and group relationships; not a new real business',measure,log},null,2)+'\n');}finally{await context.close()}
});

test('continuacion del catalogo: todos los productos y ultimo control accesibles', async ({browser}) => {
 const {context,p,base,log}=await setup(browser,390);
 try {
  await open(p,base,'?tab=productos');
  const initial=(await metrics(p)).products.map(url=>url.split('?')[0]);
  for(let index=0; index<3; index++){await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await p.waitForTimeout(1500);}
  const final=(await metrics(p)).products.map(url=>url.split('?')[0]);
  expect(new Set(final).size).toBe(final.length);
  expect(new Set(final)).toEqual(new Set(initial));
  const last=p.locator('[data-product-variant=business_profile]').last();await last.scrollIntoViewIfNeeded();await settled(p);
  const frame=await last.boundingBox(),bottom=await p.locator('[data-mobile-bottom]').boundingBox();expect(frame.y+frame.height).toBeLessThanOrEqual(bottom.y+1);
  expect(log.errors).toEqual([]);expect(log.httpFailures).toEqual([]);
  await p.screenshot({path:path.join(review,'candidate-catalog-end-390.png')});
  fs.writeFileSync(path.join(review,'continuation-result.json'),JSON.stringify({status:'PASS',initial,final,unique:true,lastCard:frame,bottomNavigation:bottom,remoteWrites:false,log},null,2)+'\n');
 } finally { await context.close(); }
});
