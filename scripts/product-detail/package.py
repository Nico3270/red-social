from pathlib import Path
import json,subprocess,shutil,hashlib,zipfile,datetime

W=Path(__file__).resolve().parents[2]
E=Path('/tmp/myckeo-product-evidence')
O=W/'artifacts/product-detail-premium-v1-20261201'
BASE='00922e3b1ef197ebe314dc49a39a0fa7e6420de8'
MAIN='499c0d15c2e05c407075f38d78e4b88b766edef3'
def git(*args):return subprocess.check_output(['git',*args],cwd=W,text=True).strip()
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def write(p,s):
 p.parent.mkdir(parents=True,exist_ok=True);p.write_text(s)

interactions=json.loads((E/'interactions.json').read_text())
assert len(interactions)==19 and all(r['status']=='passed' for r in interactions)
measures=json.loads((E/'measurements.json').read_text())
assert len(measures)==12
for m in measures:
 if m['phase']=='after':
  assert m['top']['scrollWidth']==m['width'] and m['scroll']['scrollWidth']==m['width']
recs=json.loads((E/'recommendations.json').read_text())
assert len(recs)==2 and all(r['status']=='passed' for r in recs)
smoke=json.loads(Path('/tmp/myckeo-product-smoke/test-results/playwright/results.json').read_text())
assert smoke['stats']['expected']==14 and smoke['stats']['unexpected']==0 and smoke['stats']['skipped']==0 and smoke['stats']['flaky']==0
assert git('status','--porcelain')==''
assert git('merge-base',BASE,'HEAD')==BASE
assert git('rev-parse','main')==MAIN

O.mkdir(parents=True,exist_ok=True)
for p in E.glob('*.png'):shutil.copy2(p,O/'images'/p.name) if (O/'images').exists() else ((O/'images').mkdir(),shutil.copy2(p,O/'images'/p.name))
for name in ['interactions.json','measurements.json','recommendations.json']:
 (O/'evidence').mkdir(exist_ok=True);shutil.copy2(E/name,O/'evidence'/name)
write(O/'evidence/public-smoke-results.json',json.dumps(smoke,ensure_ascii=False,indent=2))
logs={
 'build.log':'myckeo-product-build-acceptance.log',
 'typecheck.log':'myckeo-product-typecheck-acceptance.log',
 'lint.log':'myckeo-product-lint-acceptance.log',
 'focused-tests.log':'myckeo-product-focused-final.log',
 'browser.log':'myckeo-product-browser-final-verified.log',
 'recommendations.log':'myckeo-product-recommendations.log',
 'captures.log':'myckeo-product-captures-acceptance.log',
 'public-smoke.log':'myckeo-product-public-smoke-final.log',
 'baseline-build.log':'myckeo-product-baseline-build.log',
}
for dest,source in logs.items():shutil.copy2(Path('/tmp')/source,O/'evidence'/dest)
diagnostics=['myckeo-product-unit.log','myckeo-product-browser-initial.log','myckeo-product-captures-initial.log','myckeo-product-browser-final.log','myckeo-product-browser-acceptance.log','myckeo-product-focused-acceptance.log','myckeo-product-typecheck-final.log','myckeo-product-public-smoke.log']
(O/'evidence/diagnostics').mkdir(exist_ok=True)
for name in diagnostics:shutil.copy2(Path('/tmp')/name,O/'evidence/diagnostics'/name)
for source,name in [('docs/reviews/product-detail-premium-v1-20261201.md','review.md'),('docs/reviews/product-detail-premium-v1-20261201-editorial.md','editorial.md'),('scripts/product-detail/README.md','restart.md')]:shutil.copy2(W/source,O/name)
write(O/'candidate.patch',subprocess.check_output(['git','diff','--binary',BASE,'HEAD'],cwd=W,text=True))
files=git('diff','--name-only',BASE,'HEAD').splitlines()
runtime=[p for p in files if p.startswith('src/') and Path(p).suffix in ('.ts','.tsx','.css') and '.test.' not in p]
runtime_hashes={p:digest(W/p) for p in runtime}
assert all((Path('/tmp/myckeo-product-smoke')/p).is_file() and digest(Path('/tmp/myckeo-product-smoke')/p)==sha for p,sha in runtime_hashes.items())
commits=[]
for line in git('log','--reverse','--format=%H%x09%s',BASE+'..HEAD').splitlines():
 sha,title=line.split('\t',1);commits.append({'sha':sha,'title':title})
delivery={
 'branch':git('branch','--show-current'),'worktree':str(W),'base':BASE,
 'head':git('rev-parse','HEAD'),'tree':git('rev-parse','HEAD^{tree}'),
 'newPublishedMain':MAIN,'newPublishedMainTree':git('rev-parse',MAIN+'^{tree}'),
 'gitStatusPorcelain':git('status','--porcelain'),'commits':commits,'changedFiles':files,
 'applicationSnapshotMatchesSmoke':True,'applicationSourceSha256':runtime_hashes,
 'acceptance':{'publicSmoke':{'passed':14,'retries':0,'skipped':0,'flaky':0},'focusedTests':35,'mainBrowserJourneys':19,'recommendationViewports':[390,1440],'viewports':[[n,1000] for n in [320,390,768,769,1440,1920]],'physicalDevices':False,'combinedWithNewMain':False},
 'preview':{'candidate':{'url':'http://127.0.0.1:3232/producto/zenshorts-review-local','pid':214170},'baseline':{'url':'http://127.0.0.1:3233/producto/zenshorts-review-local','pid':198313},'databaseContainer':'myckeo-product-detail-review-20261201','databasePort':5544,'smokePortClosed':3234},
 'mediaProvenance':json.loads((W/'scripts/product-detail/reference.json').read_text())['provenance'],
 'referenceImageSha256':{p.name:digest(p) for p in (E/'assets').glob('*.png')},
 'scope':'Local review only; no merge, rebase, push or deployment. Future combination in a separate worktree.',
 'generatedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),
}
write(O/'delivery.json',json.dumps(delivery,ensure_ascii=False,indent=2)+'\n')
head=delivery['head'][:8]
html='''<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Myckeo · Product Detail Premium V1</title>
<style>*{box-sizing:border-box}body{margin:0;background:#faf8fa;color:#302536;font:15px/1.5 system-ui,sans-serif}main{max-width:1640px;margin:auto;padding:28px}h1{font-size:28px;line-height:1.2;margin:0 0 12px}p{max-width:100ch}a{color:#9d2254}header{padding-bottom:18px;border-bottom:1px solid #e8dde4}nav{display:flex;gap:18px;flex-wrap:wrap}label{font-weight:650}select,button{font:inherit;min-height:44px;border:1px solid #ceb9c5;border-radius:10px;background:white;color:#49364e;padding:8px 12px;margin-left:6px}select:focus-visible,a:focus-visible{outline:2px solid #a52652;outline-offset:3px}.controls{display:flex;flex-wrap:wrap;align-items:center;gap:20px;margin:24px 0}.comparison{display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:start}figure{margin:0;padding:16px;background:white;border:1px solid #eee1e8;border-radius:16px;min-width:0}figcaption{font-weight:700;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px}figure img{display:block;max-width:100%;height:auto;margin:auto;border:1px solid #ede7eb}figcaption a{font-size:13px;font-weight:500}.notice{border-left:4px solid #b62b57;padding:10px 16px;background:#fff0f5}.metrics{font-size:14px;padding:12px 0}.states{display:flex;gap:16px;flex-wrap:wrap;margin-bottom:32px}.states img{width:auto;height:200px;max-width:100%;object-fit:contain;border:1px solid #ddd;border-radius:12px}details{margin-top:26px}summary{cursor:pointer;min-height:44px;font-weight:700}footer{margin-top:32px;font-size:13px;color:#685e6c}@media(max-width:750px){main{padding:16px}.comparison{gap:12px}figure{padding:8px}h1{font-size:24px}.controls{gap:12px}}</style>
<main><header><h1>Myckeo · Ficha de producto</h1><p>Product Detail Premium V1 · candidata local para revisión. Base <code>00922e3</code> → candidata <code>__HEAD__</code>.</p><p class="notice">Social UI ya está publicado en main <code>499c0d1</code>. Esta propuesta conserva su base original y requiere reconciliación posterior en otro worktree.</p><nav><a href="review.md">Informe y reconciliación</a><a href="delivery.json">Commits, árbol y archivos</a><a href="candidate.patch">Delta revisable</a><a href="editorial.md">Pendientes editoriales</a><a href="restart.md">Reiniciar preview</a></nav></header>
<p>Ambas versiones usan el mismo texto y las tres fotos públicas de ZenShorts, con vendedor, contacto, ubicación e inventario de ensayo. Las publicaciones y reseñas del entorno son sintéticas y están identificadas. Viewports de Chromium: altura 1000 CSS px, DPR 1, escala 1. No son dispositivos físicos.</p>
<div class="controls"><label for="width">Ancho <select id="width"><option>320</option><option selected>390</option><option>768</option><option>769</option><option>1440</option><option>1920</option></select> px</label><label for="position">Recorrido <select id="position"><option value="top">Inicio</option><option value="scroll">Desplazamiento Y=600</option></select></label></div>
<div class="metrics" id="metrics" role="status"></div><div class="comparison"><figure><figcaption>Antes · base 00922e3 <a id="before-link" href="images/before-390-top.png" target="_blank">Imagen original</a></figcaption><img id="before" src="images/before-390-top.png" alt="Ficha anterior a 390 px"></figure><figure><figcaption>Después · candidata __HEAD__ <a id="after-link" href="images/after-390-top.png" target="_blank">Imagen original</a></figcaption><img id="after" src="images/after-390-top.png" alt="Ficha candidata a 390 px"></figure></div>
<details open><summary>Estados adicionales de la candidata</summary><div class="states"><a href="images/after-1440-gallery-dialog.png" target="_blank"><img src="images/after-1440-gallery-dialog.png" alt="Ampliación accesible de la fotografía completa"><br>Ampliación</a><a href="images/after-390-variant-dialog.png" target="_blank"><img src="images/after-390-variant-dialog.png" alt="Opciones y WhatsApp con el precio elegido"><br>Opciones</a><a href="images/after-390-business-context.png" target="_blank"><img src="images/after-390-business-context.png" alt="Publicación sintética separada de reseñas"><br>Contexto social móvil</a><a href="images/after-1440-business-context.png" target="_blank"><img src="images/after-1440-business-context.png" alt="Vista previa pública en escritorio"><br>Contexto social escritorio</a></div></details>
<p>Comprobado sobre esta candidata: build, tipos, lint, 35 pruebas focales, 19 recorridos de navegador, recomendaciones en dos anchos y Public smoke 14/14 con retries=0. <a href="evidence/interactions.json">Recorridos</a> · <a href="evidence/measurements.json">Medidas</a> · <a href="evidence/public-smoke-results.json">Public smoke</a>. No certifica el árbol combinado con el nuevo main.</p><footer>Extrae el ZIP y abre index.html. Todo el comparador usa archivos locales; no requiere servidor, cookies, JavaScript de la app ni conexión. Las imágenes originales permiten revisar detalles a escala completa.</footer></main>
<script>const measures=__MEASURES__;const width=document.getElementById('width'),position=document.getElementById('position');function update(){const w=Number(width.value),state=position.value;for(const phase of ['before','after']){const src=`images/${phase}-${w}-${state}.png`;document.getElementById(phase).src=src;document.getElementById(phase).alt=`${phase==='before'?'Ficha anterior':'Ficha candidata'} a ${w} × 1000 px · ${state==='top'?'inicio':'scroll 600'}`;document.getElementById(phase+'-link').href=src;}const before=measures.find(m=>m.phase==='before'&&m.width===w),after=measures.find(m=>m.phase==='after'&&m.width===w);document.getElementById('metrics').textContent=`Carrito en la carga inicial: Y=${before.top.cart.y.toFixed(1)} → ${after.top.cart.y.toFixed(1)} CSS px. Desbordamiento horizontal de la candidata: ${after.top.scrollWidth-w}px. Imágenes: ${before.top.imageFit} → ${after.top.imageFit}.`;}width.addEventListener('change',update);position.addEventListener('change',update);update();</script></html>'''
html=html.replace('__HEAD__',head).replace('__MEASURES__',json.dumps(measures,ensure_ascii=False).replace('</',r'<\/'))
write(O/'index.html',html)
write(O/'README.txt','Extraer este ZIP y abrir index.html sin conexión. El informe está en review.md; la procedencia, commits y árbol exacto en delivery.json. Solo candidata local, sin combinación con el nuevo main ni despliegue.\n')
# The archive excludes itself, and includes only the deliberately selected local files.
archive=O/'myckeo-product-detail-premium-v1-20261201.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
 for p in sorted(O.rglob('*')):
  if p.is_file() and p!=archive and p.name!='zip.sha256':z.write(p,Path('myckeo-product-detail-premium-v1-20261201')/p.relative_to(O))
write(O/'zip.sha256',digest(archive)+'  '+archive.name+'\n')
print(json.dumps({'head':delivery['head'],'tree':delivery['tree'],'changedFiles':len(files),'runtimeFilesMatchSmoke':len(runtime),'package':str(O),'zip':str(archive),'zipBytes':archive.stat().st_size},ensure_ascii=False))
