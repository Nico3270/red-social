from pathlib import Path
import subprocess,json,hashlib,shutil,zipfile,datetime,struct
W=Path(__file__).resolve().parents[2]
E=Path('/tmp/myckeo-product-combined-evidence')
O=W/'artifacts/product-detail-premium-v1-combined'
BASE='499c0d15c2e05c407075f38d78e4b88b766edef3'
ORIGINAL='2e0148872c8aafd3c5cb3559d917ffd17bf51f9e'
OLD=Path('/home/nico/worktrees/myckeo-product-detail-premium-v1-20261201')
def git(*args):return subprocess.check_output(['git',*args],cwd=W,text=True).strip()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def write(p,s):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(s)
def copy(p,q):q.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,q)
def read(name):return json.loads((E/name).read_text())
assert git('status','--porcelain')==''
for ancestor in [BASE,ORIGINAL]:subprocess.run(['git','merge-base','--is-ancestor',ancestor,'HEAD'],cwd=W,check=True)
for name,n in [('interactions.json',19),('corrections.json',9),('recommendations.json',2)]:
 rows=read(name);assert len(rows)==n and all(r['status']=='passed' for r in rows)
measures=read('measurements.json');assert len(measures)==24
for r in measures:
 if r['phase']=='after':assert r['top']['scrollWidth']==r['width'] and r['scroll']['scrollWidth']==r['width']
assert read('fixtures-before.json')['digest']==read('fixtures-after.json')['digest']
assert all(read('fixtures-after.json')['counts'][key]==0 for key in ['orders','follows','reservations'])
smoke=json.loads(Path('/tmp/myckeo-product-combined-smoke/test-results/playwright/results.json').read_text())
assert {k:smoke['stats'][k] for k in ['expected','unexpected','skipped','flaky']}=={'expected':14,'unexpected':0,'skipped':0,'flaky':0}
files=git('diff','--name-only',BASE,'HEAD').splitlines()
runtime=[f for f in files if f.startswith('src/') and Path(f).suffix in ['.ts','.tsx','.css'] and '.test.' not in f]
hashes={f:sha(W/f) for f in runtime};assert all(sha(Path('/tmp/myckeo-product-combined-smoke')/f)==h for f,h in hashes.items())
preserved=['src/ui/components/topMenu','src/ui/components/productos/AddFavorites.tsx','src/ui/components/productos/ProductCard.tsx','src/ui/components/productos/useQuickAddSelection.ts','src/store','src/perfil/helpers/catalog-group-url.ts','src/app/(catalogo)/layout.tsx','src/app/(catalogo)/perfil/[slug]/page.tsx','e2e/smoke','scripts/run-isolated-smoke.sh','prisma']
subprocess.run(['git','diff','--exit-code',BASE,'HEAD','--',*preserved],cwd=W,check=True)
assert subprocess.check_output(['git','rev-parse','HEAD'],cwd=OLD,text=True).strip()==ORIGINAL
assert subprocess.check_output(['git','status','--porcelain'],cwd=OLD,text=True).strip()==''
old_package=OLD/'artifacts/product-detail-premium-v1-20261201';old_zip=old_package/'myckeo-product-detail-premium-v1-20261201.zip'
assert sha(old_zip)==(old_package/'zip.sha256').read_text().split()[0]
O.mkdir(parents=True,exist_ok=True);images=[]
for p in sorted(E.glob('*.png')):
 if p.name.startswith(('before-','after-')):
  copy(p,O/'images'/p.name);width,height=struct.unpack('>II',p.read_bytes()[16:24]);images.append({'file':p.name,'width':width,'height':height,'sha256':sha(p)})
for name in ['interactions.json','corrections.json','recommendations.json','measurements.json','fixtures-before.json','fixtures-after.json']:copy(E/name,O/'evidence'/name)
write(O/'evidence/public-smoke-results.json',json.dumps(smoke,ensure_ascii=False,indent=2)+'\n')
for target,source in {'build.log':'build-final','main-build.log':'main-build','typecheck.log':'typecheck-final','lint.log':'lint-final','unit.log':'unit','journeys.log':'journeys-final','corrections.log':'corrections-final','recommendations.log':'recommendations','captures.log':'captures-verified','public-smoke.log':'public-smoke-final','earlier-smoke.log':'public-smoke'}.items():copy(Path('/tmp')/f'myckeo-product-combined-{source}.log',O/'evidence'/target)
for p in (E/'diagnostics').glob('*'):copy(p,O/'evidence/diagnostics'/p.name)
for name in ['after-390-top.png','after-1440-top.png']:copy(old_package/'images'/name,O/'historical-v1'/name)
copy(old_package/'delivery.json',O/'historical-v1/delivery.json')
write(O/'historical-v1/README.txt','V1 sobre base 00922e3 y otras fixtures de ubicación/cabecera. Solo referencia histórica aprobada; no forma parte de los nuevos pares equivalentes ni se presenta como ejecución nueva.\n')
for p,q in [('docs/reviews/product-detail-premium-v1-combined.md','review.md'),('docs/reviews/product-detail-premium-v1-20261201-editorial.md','editorial.md'),('scripts/product-detail-combined/README.md','restart.md')]:copy(W/p,O/q)
write(O/'candidate-vs-main.patch',subprocess.check_output(['git','diff','--binary',BASE,'HEAD'],cwd=W,text=True))
write(O/'integration-corrections.patch',subprocess.check_output(['git','diff','--binary',ORIGINAL,'HEAD'],cwd=W,text=True))
commits=[]
for line in git('log','--reverse','--format=%H%x09%P%x09%s',BASE+'..HEAD').splitlines():
 commit,parents,title=line.split('\t',2);commits.append({'sha':commit,'parents':parents.split(),'title':title})
delivery={'base':BASE,'baseTree':git('rev-parse',BASE+'^{tree}'),'head':git('rev-parse','HEAD'),'tree':git('rev-parse','HEAD^{tree}'),'originalCandidate':ORIGINAL,'originalPreserved':True,'originalZipSha256':sha(old_zip),'merge':'767525b3d4d3eaf05d17a465b76088b7ed3e08a8','branch':git('branch','--show-current'),'worktree':str(W),'gitStatus':git('status','--porcelain'),'commitsSinceMain':commits,'changedFiles':files,'sourceSha256ComparedToSmoke':hashes,'preservedMainPaths':preserved,'acceptance':{'unit':39,'mainJourneys':19,'correctionChecks':9,'recommendationViewports':[390,1440],'publicSmoke':{'passed':14,'retries':0,'skipped':0,'flaky':0},'comparisonRecords':24,'comparableScreenshots':48,'productWidths':[320,390,768,769,1440,1920],'compactViewports':[[390,844],[320,568]],'physicalDevices':False,'fixtureDigest':read('fixtures-after.json')['digest']},'preview':{'candidate':{'url':'http://127.0.0.1:3236/producto/zenshorts-review-local','pid':232754},'main':{'url':'http://127.0.0.1:3235/producto/zenshorts-review-local','pid':226882},'original':{'url':'http://127.0.0.1:3232/producto/zenshorts-review-local','pid':223588},'databaseContainer':'myckeo-product-detail-combined-20261201','databasePort':5545,'smokeClosedPort':3237},'images':images,'scope':'Local review only; main/original preserved; no push/deployment.','generatedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()}
write(O/'delivery.json',json.dumps(delivery,ensure_ascii=False,indent=2)+'\n')
extras=[('after-product-1440-recommendations.png','Recomendaciones completas · escritorio'),('after-product-390-recommendations.png','Recomendaciones completas · móvil'),('after-1440-gallery-dialog.png','Galería ampliada'),('after-390-variant-dialog.png','Diálogo comercial'),('after-390x844-commercial.png','390×844 · diálogo desplazado'),('after-320x568-commercial.png','320×568 · diálogo desplazado')]
extra_html=''.join(f'<a href="images/{p}" target="_blank"><img src="images/{p}" alt="{title}"><span>{title}</span></a>' for p,title in extras)
html=(W/'scripts/product-detail-combined/compare.html').read_text().replace('__HEAD__',delivery['head'][:8]).replace('__EXTRAS__',extra_html).replace('__DATA__',json.dumps(measures,ensure_ascii=False).replace('</',r'<\/'))
write(O/'index.html',html);write(O/'README.txt','Extraer y abrir index.html sin conexión. SHA/árbol final en delivery.json. Solo candidata local, sin integración en main ni publicación.\n')
archive=O/'myckeo-product-detail-premium-v1-combined.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
 for p in sorted(O.rglob('*')):
  if p.is_file() and p!=archive and p.name!='zip.sha256':z.write(p,Path('myckeo-product-detail-premium-v1-combined')/p.relative_to(O))
write(O/'zip.sha256',sha(archive)+'  '+archive.name+'\n')
print(json.dumps({'head':delivery['head'],'tree':delivery['tree'],'runtimeFilesMatchingSmoke':len(runtime),'zip':str(archive),'bytes':archive.stat().st_size}))
