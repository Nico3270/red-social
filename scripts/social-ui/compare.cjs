const fs = require("node:fs/promises");
const path = require("node:path");
const root = "/home/nico/myckeo-evidence/social-ui-polish-v1-20261201";
(async () => {
  const before = JSON.parse(
    await fs.readFile(path.join(root, "before/measurements.json")),
  );
  const after = JSON.parse(
    await fs.readFile(path.join(root, "after/measurements.json")),
  );
  const rows = after
    .filter((x) => x.width)
    .map((x) => {
      const b = before.find((y) => y.name === x.name && y.width === x.width);
      return { page: x.name, width: x.width, before: b, after: x };
    });
  await fs.writeFile(
    path.join(root, "comparison-data.json"),
    JSON.stringify(rows, null, 2),
  );
  await fs.writeFile(
    path.join(root, "compare.html"),
    `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Myckeo · Social UI V1</title><style>body{font:15px system-ui;margin:24px;background:#fcf8fb;color:#302536}h1{font-size:24px}label{margin-right:16px;display:inline-flex;gap:8px;align-items:center}select{min-height:44px}main{position:relative;max-width:100%;overflow:auto;border:1px solid #efdee6;background:white}figure{position:relative;width:var(--width);margin:0;height:1000px}img{width:var(--width);height:1000px;position:absolute;top:0;left:0}.after{clip-path:inset(0 0 0 var(--split))}input{width:min(600px,90vw);min-height:44px}pre{white-space:pre-wrap;font-size:12px}small{display:block;margin:12px 0;color:#625869}</style><h1>Myckeo · presencia social e interfaz V1</h1><p>Base 8c99f97 y candidata local. Datos sintéticos idénticos · viewport CSS indicado · escala 1 · DPR 1 · movimiento reducido.</p><label>Vista<select id="view"><option value="home">Portada</option><option value="profile">Perfil sin parámetros</option><option value="inicio">Inicio explícito</option><option value="recurrent">Sesión recurrente (1440)</option></select></label><label>Ancho<select id="width">${[320, 390, 430, 1279, 1280, 1439, 1440, 1920].map((w) => `<option ${w === 1440 ? "selected" : ""}>${w}</option>`).join("")}</select></label><p>Antes a la izquierda · Después a la derecha</p><input id="split" type="range" min="0" max="100" value="50" aria-label="Reparto antes y después"><main><figure id="canvas"><img id="before" alt="Versión base"><img class="after" id="after" alt="Candidata"></figure></main><small>La comparación recurrente usa el historial V0 de las dos publicaciones locales. La captura adicional recurrent-confirmed-history-1440.png prueba impresiones V1 confirmadas. El fallback recupera las mismas publicaciones locales sin adelantar contenido externo.</small><details><summary>Medidas del viewport seleccionado</summary><pre id="metrics"></pre></details><script>const rows=${JSON.stringify(rows)};const v=document.querySelector('#view'),w=document.querySelector('#width'),s=document.querySelector('#split'),c=document.querySelector('#canvas');function update(){if(v.value==='recurrent')w.value='1440';const name=v.value+'-'+w.value+'.png';document.querySelector('#before').src='before/'+name;document.querySelector('#after').src='after/'+name;c.style.setProperty('--width',w.value+'px');c.style.setProperty('--split',s.value+'%');document.querySelector('#metrics').textContent=JSON.stringify(rows.find(r=>r.page===v.value&&r.width===+w.value)||{},null,2);}v.onchange=w.onchange=s.oninput=update;update();</script></html>`,
  );
})();
