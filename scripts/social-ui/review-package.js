"use strict";
const D = window.REVIEW_DATA;
const $ = (id) => document.getElementById(id);
$("identity").textContent =
  `Rama ${D.branch} · SHA final ${D.head} · base ${D.base}`;
$("tree").textContent =
  `Árbol al empaquetar: ${D.clean ? "limpio" : "con cambios (consultar delivery.json)"}. Los tres commits originales se conservan sin reescribir.`;
const view = $("view"),
  width = $("width"),
  split = $("split"),
  canvas = $("canvas");
function compare() {
  if (view.value === "recurrent") width.value = "1440";
  width.disabled = view.value === "recurrent";
  const file = `${view.value}-${width.value}.png`;
  $("before").src = `captures/before/${file}`;
  $("after").src = `captures/after/${file}`;
  canvas.style.setProperty("--width", width.value + "px");
  canvas.style.setProperty("--ratio", width.value + "/1000");
  canvas.style.setProperty("--split", split.value + "%");
  document
    .querySelector(".canvas-scroll")
    .classList.toggle("actual", $("fit").value === "actual");
  const m = D.measurements.find(
    (r) => r.page === view.value && r.width === +width.value,
  );
  $("metrics").textContent = JSON.stringify(
    m || {
      note: "Sesión recurrente V0: dos publicaciones locales vistas; la candidata migra IDs no confirmados y conserva preferencias.",
    },
    null,
    2,
  );
}
view.onchange = width.onchange = $("fit").onchange = split.oninput = compare;
compare();
for (const item of D.journeys) {
  const o = document.createElement("option");
  o.value = item.id;
  o.textContent = item.title;
  $("journey").append(o);
}
function journey() {
  const item = D.journeys.find((j) => j.id === $("journey").value);
  $("journey-note").textContent = item.note;
  $("shots").replaceChildren();
  for (const shot of item.shots) {
    const f = document.createElement("figure"),
      a = document.createElement("a"),
      img = document.createElement("img"),
      cap = document.createElement("figcaption");
    a.href = shot.file;
    a.target = "_blank";
    img.src = shot.file;
    img.alt = shot.caption;
    img.loading = "lazy";
    cap.textContent = shot.caption;
    a.append(img);
    f.append(a, cap);
    $("shots").append(f);
  }
}
$("journey").onchange = journey;
journey();
for (const run of D.timings) {
  const row = document.createElement("tr");
  const nav = run.trace.find((e) => e.event === "navigation-visible"),
    first = run.trace.find((e) => e.event === "first-useful-visible");
  for (const value of [
    `${run.phase} · ${run.scenario}`,
    `${run.injectedDelayMs} ms`,
    nav ? Math.round(nav.at) + " ms" : "no registrado",
    first ? Math.round(first.at) + " ms" : "no registrado",
    run.injectedDelayMs
      ? "Transporte local con retención artificial"
      : "Transporte local sin demora inyectada",
  ]) {
    const c = document.createElement("td");
    c.textContent = value;
    row.append(c);
  }
  $("timing").append(row);
}
for (const c of D.commits) {
  const li = document.createElement("li"),
    link = document.createElement("a"),
    patch = document.createElement("a");
  link.href = `deltas/${c.sha}.html`;
  link.textContent = `${c.sha} · ${c.subject}`;
  patch.href = `deltas/${c.sha}.patch`;
  patch.textContent = " parche";
  li.append(link, document.createTextNode(" · "), patch);
  $("commits").append(li);
}

if (D.baseDivergedFromRemoteAtPackaging) {
  const note = document.createElement("p");
  note.textContent = `Main observado al empaquetar: ${D.originMainObservedAtPackaging}. La candidata mantiene la base acordada; no se incorporó este avance. La integración y su CI combinado quedan pendientes.`;
  document.getElementById("identity").after(note);
}
