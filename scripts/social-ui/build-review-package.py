"""Build a whitelist-only, file:// review package from existing local evidence."""
import datetime
import hashlib
import html
import json
from pathlib import Path
import re
import shutil
import subprocess
import unicodedata
import zipfile

REPO = Path(__file__).resolve().parents[2]
EVIDENCE = Path('/home/nico/myckeo-evidence/social-ui-polish-v1-20261201')
BASE = '8c99f978fff86454f47e6b93c3113e7efb8c6f8e'
ORIGINAL = ['c6edd2a7dc240824db56750824199b810fc5fa96', 'caf11fa63076504ea3e0ed7a43b462d5e1360b7d', '70f5f1dc0a94ccb600086b631d0a0d3c1c32cc9a']
PACKAGE = EVIDENCE / 'visual-review-package'
ZIP = EVIDENCE / 'myckeo-social-ui-polish-v1-visual-review-20261201.zip'

def git(*args):
    return subprocess.check_output(['git', *args], cwd=REPO, text=True).strip()

def read(name):
    return json.loads((EVIDENCE / name).read_text())

def sha(content):
    return hashlib.sha256(content).hexdigest()

def slug(value):
    value = unicodedata.normalize('NFKD', value).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', value).strip('-')

def inline(value):
    value = html.escape(value)
    value = re.sub(r'`([^`]+)`', r'<code>\1</code>', value)
    value = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', value)
    def link(m):
        label, url = m.group(1), html.unescape(m.group(2))
        if url.startswith(('http:', 'https:', '/home/')):
            return label + ' <code>' + html.escape(url) + '</code>'
        url = url.replace('social-ui-polish-v1-20261201-editorial.md', 'editorial.html')
        url = url.replace('social-ui-polish-v1-visual-package.md', 'visual-package.html')
        return '<a href="' + html.escape(url, quote=True) + '">' + label + '</a>'
    return re.sub(r'\[([^\]]+)\]\(([^)]+)\)', link, value)

def markdown(source):
    out=[]; lines=source.splitlines(); i=0; in_list=False
    while i < len(lines):
        line=lines[i]
        if not line.lstrip().startswith(('- ', '* ')) and in_list:
            out.append('</ul>');in_list=False
        if line.startswith('```'):
            code=[];i+=1
            while i<len(lines) and not lines[i].startswith('```'):
                code.append(lines[i]);i+=1
            out.append('<pre>'+html.escape('\n'.join(code))+'</pre>')
        elif line.startswith('|'):
            rows=[]
            while i<len(lines) and lines[i].startswith('|'):
                cells=[c.strip() for c in lines[i].strip().strip('|').split('|')]
                if not all(re.fullmatch(r'[- :]+', c) for c in cells): rows.append(cells)
                i+=1
            out.append('<div class="table-scroll"><table>')
            for j,row in enumerate(rows):
                tag='th' if j==0 else 'td'
                out.append('<tr>'+''.join(f'<{tag}>{inline(c)}</{tag}>' for c in row)+'</tr>')
            out.append('</table></div>');continue
        elif line.startswith('#'):
            level=min(len(line)-len(line.lstrip('#')),6); text=line[level:].strip()
            out.append(f'<h{level} id="{slug(text)}">{inline(text)}</h{level}>')
        elif line.lstrip().startswith(('- ', '* ')):
            if not in_list: out.append('<ul>');in_list=True
            out.append('<li>'+inline(line.lstrip()[2:])+'</li>')
        elif line: out.append('<p>'+inline(line)+'</p>')
        i+=1
    if in_list:out.append('</ul>')
    return '\n'.join(out)

def report_page(title, body, patch=False):
    return ('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
      '<link rel="stylesheet" href="../assets/review.css"><title>'+html.escape(title)+'</title><body><header>'
      '<a href="../index.html">← Revisión completa</a></header><main class="'+('patch' if patch else '')+'">'+body+'</main></body></html>')

def build():
    # Only remove our own generated staging folder, never source evidence.
    if PACKAGE.exists():
        marker=PACKAGE/'.myckeo-review-package'
        if not marker.exists(): raise RuntimeError('Refusing to overwrite an unowned folder')
        shutil.rmtree(PACKAGE)
    for folder in ['assets','captures/before','captures/after','reports','evidence','deltas']:
        (PACKAGE/folder).mkdir(parents=True,exist_ok=True)
    (PACKAGE/'.myckeo-review-package').write_text('Generated review package; no application runtime.\n')
    for phase in ['before','after']:
        for p in sorted((EVIDENCE/phase).glob('*.png')):
            if p.is_symlink(): raise RuntimeError('No symlinked evidence allowed')
            shutil.copyfile(p,PACKAGE/'captures'/phase/p.name)
    selected=['policy-tests.log','regressions.log','profile-route-tests.log','profile-regressions.log',
      'commercial-recovery-tests.log','final-focused-tests.log','review-load-tests.log','review-build.log',
      'review-typecheck.log','review-lint.log','before-source-probe.json','after-source-probe.json',
      'controlled-trace.json','comparison-data.json','tab-geometry.json','layout-verification.json',
      'browser-verification.json','continuation-verification.json','commerce-verification.json','edge-verification.json',
      'local-inventory-after.json','public-groups.json','public-inventory.json','review-captures.json','review-favorite.json','review-scroll.json','load-before.json','load-after.json']
    for name in selected:
        source=EVIDENCE/name
        if not source.is_file(): raise RuntimeError('Missing selected evidence: '+name)
        shutil.copyfile(source,PACKAGE/'evidence'/name)
    shutil.copyfile(EVIDENCE/'delivery.json',PACKAGE/'evidence/prior-delivery.json')
    docs=[('social-ui-polish-v1-visual-package.md','visual-package'),('social-ui-polish-v1-20261201.md','original-report'),('social-ui-polish-v1-20261201-editorial.md','editorial')]
    for name,dest in docs:
        source=(REPO/'docs/reviews'/name).read_text()
        (PACKAGE/'reports'/(dest+'.md')).write_text(source)
        (PACKAGE/'reports'/(dest+'.html')).write_text(report_page(dest,markdown(source)))
    commits=[]
    for line in git('log','--reverse','--format=%H %s',BASE+'..HEAD').splitlines():
        commit,subject=line.split(' ',1);diff=git('show','--format=','--no-ext-diff',commit)
        commits.append({'sha':commit,'subject':subject,'originalReviewCommit':commit in ORIGINAL})
        (PACKAGE/'deltas'/(commit+'.patch')).write_text(diff+'\n')
        stats=git('show','--format=','--stat',commit)
        body='<h1>'+html.escape(subject)+'</h1><p><code>'+commit+'</code></p><pre>'+html.escape(stats)+'</pre><pre>'+html.escape(diff)+'</pre>'
        (PACKAGE/'deltas'/(commit+'.html')).write_text(report_page(subject,body,True))
    assert all(c in [x['sha'] for x in commits] for c in ORIGINAL)
    paths=['src/actions/perfil/getInfoPerfilSlugNegocio.test.ts','src/actions/perfil/getInfoPerfilSlugNegocio.ts','jest.config.js','src/app/(catalogo)/perfil/[slug]/page.tsx']
    provenance={'base':BASE,'testChanged':False,'newSkipsOrExclusions':False,'files':[]}
    for name in paths:
        old=subprocess.check_output(['git','show',BASE+':'+name],cwd=REPO)
        current=(REPO/name).read_bytes(); entry={'path':name,'baseSha256':sha(old),'candidateSha256':sha(current),'identical':old==current,'delta':git('diff',BASE,'HEAD','--',name)}
        if name.endswith('page.tsx'):
            entry.update({'baseTextualLoaderCalls':old.count(b'getInfoPerfilBySlugNegocio(slug)'), 'candidateTextualLoaderCalls':current.count(b'getInfoPerfilBySlugNegocio(slug)'), 'baseHelperConsumers':old.count(b'await getProfilePageData(slug)'), 'candidateHelperConsumers':current.count(b'await getProfilePageData(slug)')})
        else:assert old==current, 'Unexpected change to inherited test/config/loader'
        provenance['files'].append(entry)
    (PACKAGE/'evidence/inherited-failure-provenance.json').write_text(json.dumps(provenance,ensure_ascii=False,indent=2))
    clean=not bool(git('status','--porcelain'))
    try:
        remote_main=git('ls-remote','origin','refs/heads/main').split()[0]
        remote_source='ls-remote; read only'
    except subprocess.CalledProcessError:
        remote_main=git('rev-parse','origin/main')
        remote_source='cached tracking ref; not a current remote observation'
    files=subprocess.check_output(['git','diff','--name-only','-z',BASE,'HEAD'],cwd=REPO).decode().split('\0')
    files=[f for f in files if f]
    metadata={'status':'MYCKEO_SOCIAL_UI_POLISH_V1_VISUAL_REVIEW_PACKAGE_READY','head':git('rev-parse','HEAD'),'base':BASE,'originalReviewCommits':ORIGINAL,'branch':git('branch','--show-current'),'worktree':str(REPO),'tree':{'clean':clean,'porcelain':git('status','--porcelain')},'commits':commits,'files':files,'createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'applicationChangesAfterOriginalReview':['4025daf: release eligible social/local content without waiting for secondary sources; stable column and late-error placement'],'tests':{'priorFocalized':{'passed':171,'failed':0,'suites':14,'reused':True},'priorExtended':{'passed':85,'failed':1,'suites':6,'reused':True},'newLoadSuites':{'passed':18,'failed':0,'suites':2,'overlapWithPriorCases':14,'newCases':4},'priorBrowserCases':22,'priorWidthRouteCombinations':28,'widthRouteCombinationsIncludedInBrowserCases':True,'loadBeforeObservations':2,'loadAfterChecks':3,'combinedPublicSmokeRun':False},'offlineValidation':'pending; recorded after extraction','exclusions':['environment files','credentials','databases','node_modules','.next','unrelated evidence/worktrees'],'onlineServicesRequired':False,'originMainObservedAtPackaging':remote_main,'remoteObservationSource':remote_source,'baseDivergedFromRemoteAtPackaging':remote_main!=BASE,'mainChangedByThisWork':False,'merged':False,'pushed':False,'deployed':False}
    (PACKAGE/'delivery.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2))
    (PACKAGE/'files-changed.txt').write_text('\n'.join(files)+'\n')
    shutil.copyfile(REPO/'scripts/social-ui/review-package.html',PACKAGE/'index.html')
    shutil.copyfile(REPO/'scripts/social-ui/review-package.css',PACKAGE/'assets/review.css')
    shutil.copyfile(REPO/'scripts/social-ui/review-package.js',PACKAGE/'assets/review.js')
    def shot(file,caption,phase='after'):return {'file':f'captures/{phase}/{file}','caption':caption}
    journeys=[
      {'id':'scroll','title':'Antes y después del scroll · 1440 / 390','note':'Cada par se capturó en el mismo contexto y viewport con la versión posterior al ajuste de carga. La cabecera y la navegación permanecen visibles; la portada e identidad se desplazan. No se presenta como comparación de commits.', 'shots':[shot(f'review-scroll-pair-{view}-{w}-{y}.png',f'{view} · {w} · scroll {y} px') for view in ['home','menu'] for w in [1440,390] for y in [0,650]]},
      {'id':'explicit','title':'Destinos explícitos · Menú / grupo / sección','note':'Menú conserva los 19 productos. Grupo mantiene el inventario completo con contexto destacado. La sección válida usa la fixture UNLISTED de dos productos para comprobar el filtro, sin alterar el restaurante de comparación.','shots':[shot('review-menu-1440.png','?tab=productos · 1440'),shot('review-menu-390.png','?tab=productos · 390'),shot('review-group-1440.png','?group=grupo-0 · 1440'),shot('review-section-1440.png','?section=accesorios · fixture de sección')]},
      {'id':'actions','title':'Seguir, Evalúanos, Cómo llegar y favoritos','note':'Fixture local adicional de acciones habilitadas; no es actividad del restaurante real. Se conserva Reservar. El favorito está seleccionado y aria-pressed=true. No se envió ninguna encuesta, reserva o mensaje.','shots':[shot('review-actions-1440.png','Acciones secundarias / principales · 1440'),shot('review-actions-390.png','Acciones secundarias · 390'),shot('review-actions-favorite-390.png','Favorito seleccionado y aria-pressed=true · 390')]},
      {'id':'empty','title':'Sin publicaciones / sin oferta / pocos datos','note':'La ausencia social se declara; no se inventan publicaciones. El negocio vacío y el profesional con un servicio usan fixtures separadas de la comparación.','shots':[shot('social-empty-1440.png','Fuente social vacía · revisión original'),shot('review-empty-offer-1440.png','Sin oferta · 1440'),shot('review-empty-offer-390.png','Sin oferta · 390'),shot('review-few-data-1440.png','Profesional con un servicio y sin publicaciones')]},
      {'id':'recurrent','title':'Recurrencia confirmada y continuidad','note':'V0: IDs antiguos sin prueba de exposición. V1: impresiones confirmadas; recuperación por fuente. Las comprobaciones de cursores, inventario y diálogo están en sus JSON, sin modificar los tests de CI.','shots':[shot('recurrent-1440.png','V0 · antes','before'),shot('recurrent-1440.png','V0 · candidata'),shot('recurrent-confirmed-history-1440.png','V1 · ambas publicaciones locales ya vistas')]},
      {'id':'load','title':'Error secundario tardío con diálogo abierto','note':'Captura de la comprobación focalizada posterior: el contenido útil no espera a servicios, el diálogo sigue abierto al vencer el plazo y el error se añade después del contenido. Ver trazas y límites, no tomar el timeout como objetivo de carga.','shots':[shot('load-timeout-dialog.png','Diálogo conservado al fallar la fuente secundaria')]},
      {'id':'tabs','title':'Marco de las cinco pestañas · 1440','note':'Capturas ya existentes: misma posición del carril izquierdo entre las cinco vistas.','shots':[shot('tab-'+x+'-1440.png',x.replace('-',' ')) for x in ['Para-ti','Productos','Negocios','Publicaciones','Servicios']]},
    ]
    for item in journeys:
        for s in item['shots']:assert (PACKAGE/s['file']).is_file(),s['file']
    dataset={**{k:metadata[k] for k in ['head','base','branch','commits','originMainObservedAtPackaging','baseDivergedFromRemoteAtPackaging']},'clean':clean,'measurements':read('comparison-data.json'),'timings':read('load-before.json')+read('load-after.json'),'journeys':journeys}
    (PACKAGE/'assets/data.js').write_text('window.REVIEW_DATA = '+json.dumps(dataset,ensure_ascii=False)+';\n')
    (PACKAGE/'offline-validation.json').write_text(json.dumps({'status':'pending'}))
    assets={str(p.relative_to(PACKAGE)):sha(p.read_bytes()) for p in sorted(PACKAGE.rglob('*')) if p.is_file() and str(p.relative_to(PACKAGE)) not in ['delivery.json','offline-validation.json']}
    (PACKAGE/'assets-sha256.json').write_text(json.dumps(assets,indent=2))
    archive();print(str(ZIP))

def archive():
    with zipfile.ZipFile(ZIP,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for p in sorted(PACKAGE.rglob('*')):
            if p.is_file():z.write(p,str(p.relative_to(PACKAGE)))

if __name__=='__main__':build()
