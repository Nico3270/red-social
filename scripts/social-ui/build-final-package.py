"""Static review package: only whitelisted evidence, never the application runtime."""
from pathlib import Path
import datetime, hashlib, html, importlib.util, json, re, shutil, subprocess, zipfile, sys
sys.dont_write_bytecode = True

REPO=Path(__file__).resolve().parents[2]
ROOT=Path('/home/nico/myckeo-evidence/social-ui-polish-v1-final-20261201')
PRIOR=Path('/home/nico/myckeo-evidence/social-ui-polish-v1-20261201/visual-review-package')
PACKAGE=ROOT/'portable-review'
BASE='00922e3b1ef197ebe314dc49a39a0fa7e6420de8'
UI='6b17b6d2d8fac5f8c1dbd4f8315c251d39b51e0d'
def git(*args):return subprocess.check_output(['git',*args],cwd=REPO,text=True).strip()
def dump(path,value):path.write_text(json.dumps(value,ensure_ascii=False,indent=2))
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
    assert not git('status','--porcelain'),'Commit the review before packaging'
    if PACKAGE.exists():
        assert (PACKAGE/'.owned-social-final-package').exists()
        shutil.rmtree(PACKAGE)
    PACKAGE.mkdir();(PACKAGE/'.owned-social-final-package').write_text('Owned generated artifact\n')
    shutil.copytree(PRIOR,PACKAGE/'approved-v1')
    # Preserve historical image, but identify its transient state in that viewer.
    archived=PACKAGE/'approved-v1/index.html'
    content=archived.read_text().replace('<body>','<body><p style="padding:16px;background:#fff1f6">Archivo histórico: la imagen V0 posterior es un estado transitorio de carga. <a href="../index.html">Abrir comparación final con V0 estabilizado</a>.</p>',1)
    archived.write_text(content)
    child_assets=PACKAGE/"approved-v1/assets-sha256.json"
    child_hashes=json.loads(child_assets.read_text());child_hashes["index.html"]=digest(archived);dump(child_assets,child_hashes)
    for phase in ['before','after']:
        shutil.copytree(ROOT/phase,PACKAGE/'captures'/phase)
    (PACKAGE/'evidence').mkdir();(PACKAGE/'reports').mkdir();(PACKAGE/'deltas').mkdir()
    evidence=['public-smoke-acceptance.log','public-smoke-final.log','unit-tests.log','unit-acceptance.log','unit-exits.txt','inherited-assertion.log','lint.log','typecheck-initial.log','captures-before.json','captures-after.json','interactions-before.json','interactions-after.json','recurrent-v0-stable.json','visual-fixture.log','inventory-final.json','inherited-provenance-final.json','interactions-after.log','interactions-after-final.log','interactions-final-acceptance.log']
    for name in evidence:
        shutil.copyfile(ROOT/name,PACKAGE/'evidence'/name)
    for name in ['fixtures.json','bootstrap-state.json','startup.json']:
        shutil.copyfile(REPO/'e2e/smoke/.generated'/name,PACKAGE/'evidence'/('smoke-'+name))
    results=json.loads((REPO/'test-results/playwright/results.json').read_text())
    assert results['stats']['expected']==14 and results['stats']['unexpected']==0 and results['stats']['skipped']==0 and results['stats']['flaky']==0
    assert all(p['retries']==0 for p in results['config']['projects'])
    shutil.copyfile(REPO/'test-results/playwright/results.json',PACKAGE/'evidence/public-smoke-results.json')
    spec=importlib.util.spec_from_file_location('prior_builder',REPO/'scripts/social-ui/build-review-package.py')
    old=importlib.util.module_from_spec(spec);spec.loader.exec_module(old)
    report=(REPO/'docs/reviews/social-ui-polish-v1-combined-final-20261201.md').read_text()
    (PACKAGE/'reports/final.md').write_text(report)
    css='../approved-v1/assets/review.css'
    (PACKAGE/'reports/final.html').write_text('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Informe final combinado</title><link rel="stylesheet" href="'+css+'"><body><header><a href="../index.html">← Comparador final</a></header><main>'+old.markdown(report)+'</main></body></html>')
    commits=[]
    for line in git('log','--first-parent','--reverse','--format=%H %s',BASE+'..HEAD').splitlines():
        sha,subject=line.split(' ',1);parents=git('show','-s','--format=%P',sha).split()
        commits.append({'sha':sha,'subject':subject,'parents':parents})
        delta=git('diff',parents[0],sha,'--')
        (PACKAGE/'deltas'/(sha+'.patch')).write_text(delta+'\n')
        (PACKAGE/'deltas'/(sha+'.html')).write_text('<!doctype html><html lang="es"><meta charset="utf-8"><title>'+html.escape(subject)+'</title><a href="../index.html">← Comparador final</a><h1>'+html.escape(subject)+'</h1><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+html.escape(delta)+'</pre></html>')
    head=git('rev-parse','HEAD');remote=git('ls-remote','origin','refs/heads/main').split()[0]
    files=git('diff','--name-only',BASE,'HEAD').splitlines()
    infra=[f for f in files if f.startswith('.github/') or f in ['playwright.config.ts','package.json','e2e/smoke/seed-isolated.ts','e2e/smoke/generate-fixtures.ts','e2e/smoke/global-setup.ts'] or re.match(r'scripts/(smoke-|run-public-smoke|run-isolated-smoke|prepare-smoke|build-smoke|check-smoke)',f)]
    assert not infra,infra
    assert git('rev-parse','prototype/social-ui-polish-v1-20261201')==UI
    tests={'publicSmoke':{'passed':14,'failed':0,'skipped':0,'flaky':0,'retries':0,'freshCombinedExecution':True},'unitAcceptance':{'passed':99,'failed':0,'suites':8,'coverage':False},'inheritedAssertion':{'passed':16,'failed':1,'suites':1,'unchangedSinceOriginalBase':True},'historicalBrowserCases':{'count':22,'reused':True},'historicalWidthRouteCombinations':{'count':28,'includedInHistoricalBrowserCases':True,'reused':True}}
    interactions=json.loads((ROOT/'interactions-after.json').read_text())
    tests['newInteractiveChecks']=len(interactions)
    metadata={'status':'MYCKEO_SOCIAL_UI_POLISH_V1_COMBINED_FINAL_READY_FOR_REVIEW','head':head,'base':BASE,'approvedUI':UI,'branch':git('branch','--show-current'),'worktree':str(REPO),'tree':{'clean':True,'porcelain':''},'originMainObservedAtPackaging':remote,'remoteAdvancedSinceBase':remote!=BASE,'originalUIBranchPreserved':True,'infrastructureDifferencesFromMain':infra,'commits':commits,'files':files,'tests':tests,'offlineValidation':'pending extraction','mergedIntoMain':False,'pushed':False,'deployed':False,'createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat()}
    dump(PACKAGE/'delivery.json',metadata)
    scenarios=[('menu-scroll','Favoritos debajo del filtro',[320,390,1440]),('actions','Oferta sin publicaciones',[390,1440]),('few-data','Servicio sin publicaciones',[390,1440]),('businesses','Negocios escasos por ámbito',[390,1440,1920]),('products','Precio y acciones de Productos',[320,390,1440,1920]),('mixed','Inicio mixto conservado',[390,1440]),('empty','Vacío existente conservado',[390])]
    cases=[]
    for name,label,widths in scenarios:
        for w in widths:
            cases.append({'label':f'{label} · {w}','width':w,'before':f'captures/before/{name}-{w}.png','after':f'captures/after/{name}-{w}.png','note':'Mismos datos sintéticos, viewport CSS, escala 1 y DPR 1. Antes: aplicación aprobada 6b17b6d (main solo aporta CI); después: árbol combinado. Scroll 650 px en Menú; resto arriba.'})
    cases.append({'label':'Recurrente V0 · estabilizado · 1440','width':1440,'before':'approved-v1/captures/before/recurrent-1440.png','after':'captures/after/recurrent-v0-stable-1440.png','beforeLabel':'Antes histórico · base 8c99f97','note':'Mismos dos IDs legacy persistidos V0; la candidata migra sin considerarlos impresiones confirmadas. La captura anterior histórica conserva su aviso de cookies. El escenario V1 confirmado es diferente y figura aparte.'})
    galleries=[{'label':'Diálogos sobre filtros y cabecera','note':'Interacción real de Elegir, sin confirmar compra ni enviar pedidos.','shots':[{'file':f'captures/after/dialog-{w}.png','label':f'Diálogo · {w}'}for w in [320,390,1440]]},{'label':'Precios largos en el ancho real','note':'Sustitución temporal del texto del precio en el DOM para medir tipografía. No cambia precio, variantes ni datos del catálogo.','shots':[{'file':f'captures/after/long-price-{w}.png','label':f'Precio largo · {w}'}for w in [320,390,1440,1920]]},{'label':'V0 transitorio / V0 estable / V1 confirmado','note':'La carga histórica V0 se conserva como transitorio, no como resultado final. V1 contiene impresiones confirmadas y no comparte exactamente el estado inicial de V0.','shots':[{'file':'approved-v1/captures/after/recurrent-1440.png','label':'V0 histórico · estado transitorio de carga'},{'file':'captures/after/recurrent-v0-stable-1440.png','label':'V0 estabilizado · candidata final'},{'file':'approved-v1/captures/after/recurrent-confirmed-history-1440.png','label':'V1 confirmado · evidencia reutilizada, escenario distinto'}]},{'label':'Servicios escasos · componente reutilizado','note':'Listado acotado por ámbito; mismas consultas y ranking.','shots':[{'file':'captures/after/services-1440.png','label':'Servicios · 1440'}]}]
    data={'head':head,'base':BASE,'clean':True,'cases':cases,'galleries':galleries,'commits':commits,'acceptance':f'Public smoke final: 14/14, retries=0, sin omitidas ni flaky; cierre y fixtures verificados. Unitarias: 99/99 en 8 suites; aserción heredada separada: 16 aprobadas y 1 fallo. Interacciones focalizadas nuevas: {len(interactions)}. Los 22 casos y 28 combinaciones históricos son reutilizados.'}
    (PACKAGE/'data.js').write_text('window.FINAL_REVIEW = '+json.dumps(data,ensure_ascii=False)+';\n')
    shutil.copyfile(REPO/'scripts/social-ui/final-package.html',PACKAGE/'index.html')
    # Whitelist above, followed by a credential-pattern and banned-path check.
    patterns=[r'sk-proj-[A-Za-z0-9_-]{20,}',r'AKIA[A-Z0-9]{16}',r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',r'''postgres(?:ql)?://[^\s"']+''']
    for f in PACKAGE.rglob('*'):
        if not f.is_file():continue
        assert not f.is_symlink()
        assert not any(x.startswith('.env')or x in ['node_modules','.next','.git']for x in f.relative_to(PACKAGE).parts)
        assert f.suffix not in ['.db','.sqlite','.sql','.pem']
        if f.suffix in ['.html','.js','.json','.md','.patch','.log','.txt','.css']:
            for pattern in patterns:assert not re.search(pattern,f.read_text()),str(f)
    dump(PACKAGE/'package-safety.json',{'whitelistOnly':True,'bannedPathsFound':[],'usableCredentialPatternsFound':[]})
    dump(PACKAGE/'assets-sha256.json',{str(f.relative_to(PACKAGE)):digest(f)for f in sorted(PACKAGE.rglob('*'))if f.is_file()and str(f.relative_to(PACKAGE))not in ['delivery.json','offline-validation.json']})
    archive()
def archive():
    output=ROOT/'myckeo-social-ui-polish-v1-combined-final-20261201.zip'
    with zipfile.ZipFile(output,'w',zipfile.ZIP_DEFLATED,compresslevel=6)as z:
        for f in sorted(PACKAGE.rglob('*')):
            if f.is_file():z.write(f,str(f.relative_to(PACKAGE)))
    output.with_suffix('.zip.sha256').write_text(digest(output)+'  '+output.name+'\n')
    print(output)
if __name__=='__main__':build()
