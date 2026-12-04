/* COLDLINE - simulated cold-chain telemetry. Vanilla JS. */
"use strict";

var BAND_HI = 4;    /* deg C, top of band */
var WARN_AT = 3.4;  /* near top of band */
var N = 90;         /* trace points per probe */

var ZONES = [
  ["P-01", "Dock 1", 2.1, false],
  ["P-02", "Dock 2", 2.4, false],
  ["P-03", "Cooler A", 1.6, false],
  ["P-04", "Cooler B", 1.9, false],
  ["P-05", "Ripening 1", 3.0, false],
  ["P-06", "Ripening 2", 3.2, false],
  ["P-07", "Tunnel 3", 2.7, false],
  ["P-08", "Yard North", 2.2, false],
  ["P-09", "Yard South", 2.5, false],
  ["P-10", "Trailer 12", 2.0, true],
  ["P-11", "Trailer 7", 2.3, false],
  ["P-12", "Bead 5", 2.6, false]
];

var probes = ZONES.map(function (z) {
  return {
    id: z[0], name: z[1], base: z[2], trouble: z[3],
    temp: z[2] + (Math.random() - 0.5) * 0.4,
    door: false,
    batt: 78 + Math.floor(Math.random() * 20),
    state: "ok", acked: false, ago: 0,
    hist: []
  };
});

var selected = null, muted = false;

function $(id) { return document.getElementById(id); }

/* ---------- probe cards ---------- */

var grid = $("zone-grid"), cards = {};
probes.forEach(function (p) {
  var b = document.createElement("button");
  b.type = "button";
  b.className = "probe";
  b.innerHTML =
    '<span class="probe-top"><span class="probe-id">' + p.id + "</span>" +
    '<span class="probe-zone">' + p.name + "</span></span>" +
    '<span class="probe-temp"><span class="t"></span><small> deg C</small></span>' +
    '<span class="probe-foot"><span class="led"></span><span class="batt">batt ' + p.batt + "%</span></span>";
  b.addEventListener("click", function () { select(p); });
  grid.appendChild(b);
  cards[p.id] = b;
});

/* ---------- paper trail ---------- */

var logList = $("log-list");

function hhmmss() {
  var d = new Date();
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
}

function addLog(kind, msg) {
  if (muted && kind !== "ok") return;
  var empty = logList.querySelector(".log-empty");
  if (empty) empty.remove();
  var li = document.createElement("li");
  li.className = "log-item log-item--" + kind;
  var t = document.createElement("time");
  t.textContent = hhmmss();
  var b = document.createElement("b");
  b.textContent = msg;
  li.appendChild(t);
  li.appendChild(b);
  logList.insertBefore(li, logList.firstChild);
  while (logList.children.length > 40) logList.removeChild(logList.lastChild);
}

/* ---------- simulation ---------- */

function step(p) {
  var drift;
  if (p.trouble) {
    drift = 0.05 + Math.random() * 0.05;   /* failing seal: climbs */
    if (p.temp > 7.5) {
      p.trouble = false;
      addLog("ok", p.id + " " + p.name + " - seal re-seated, back in band");
    }
  } else {
    drift = (Math.random() - 0.5) * 0.12;
  }
  p.temp += drift + (p.base - p.temp) * 0.02;
  if (p.door) p.temp += 0.12 + Math.random() * 0.18;
  if (Math.random() < 0.02) p.door = !p.door;
  if (Math.random() < 0.01) p.batt = Math.max(4, p.batt - 1);
  p.ago = 0;
  p.hist.push(p.temp);
  if (p.hist.length > N) p.hist.shift();

  var next = p.temp > BAND_HI ? "alert" : (p.temp > WARN_AT ? "warn" : "ok");
  if (next !== p.state) {
    p.state = next;
    p.acked = false;
    if (next === "alert") {
      addLog("alert", p.id + " " + p.name + " - ABOVE BAND (" + p.temp.toFixed(1) + " deg C)");
    } else if (next === "warn") {
      addLog("warn", p.id + " " + p.name + " - near band edge (" + p.temp.toFixed(1) + " deg C)");
    } else {
      addLog("ok", p.id + " " + p.name + " - back in band (" + p.temp.toFixed(1) + " deg C)");
    }
  }
}

/* ---------- render ---------- */

function renderCard(p) {
  var c = cards[p.id];
  c.classList.toggle("probe--warn", p.state === "warn");
  c.classList.toggle("probe--alert", p.state === "alert");
  c.classList.toggle("probe--door", p.door);
  c.classList.toggle("probe--sel", selected === p);
  c.querySelector(".t").textContent = p.temp.toFixed(1);
  c.querySelector(".batt").textContent = "batt " + p.batt + "%";
}

function renderTrace() {
  var path = $("trace-path"), dot = $("trace-dot");
  if (!selected || selected.hist.length < 2) {
    path.setAttribute("d", "");
    dot.setAttribute("r", "0");
    return;
  }
  var h = selected.hist, W = 640, H = 260, lo = -1, hi = 9;
  function y(v) { return H - ((v - lo) / (hi - lo)) * H; }
  var d = "";
  for (var i = 0; i < h.length; i++) {
    d += (i ? "L" : "M") + (i / (N - 1) * W).toFixed(1) + " " + y(h[i]).toFixed(1);
  }
  path.setAttribute("d", d);
  dot.setAttribute("cx", ((h.length - 1) / (N - 1) * W).toFixed(1));
  dot.setAttribute("cy", y(h[h.length - 1]).toFixed(1));
  dot.setAttribute("r", "4");

  $("tr-now").textContent = selected.temp.toFixed(1) + " deg C";
  $("tr-min").textContent = Math.min.apply(null, h).toFixed(1) + " deg C";
  $("tr-max").textContent = Math.max.apply(null, h).toFixed(1) + " deg C";
  $("tr-door").textContent = selected.door ? "yes" : "closed";
  $("tr-batt").textContent = selected.batt + " %";
  $("tr-ago").textContent = selected.ago <= 2 ? selected.ago + " s" : "--";
  $("btn-ack").disabled = !(selected.state === "alert" && !selected.acked);
}

function renderSummary() {
  var ok = 0, warn = 0, alert = 0, open = 0;
  probes.forEach(function (p) {
    if (p.door) open++;
    if (p.state === "alert") alert++;
    else if (p.state === "warn") warn++;
    else ok++;
  });
  $("sum-probes").textContent = probes.length;
  $("sum-ok").textContent = ok;
  $("sum-warn").textContent = warn;
  $("sum-alert").textContent = alert;
  $("sum-open").textContent = open;

  var st = $("board-state");
  st.classList.remove("warn", "alert");
  if (alert) { st.textContent = alert + " IN ALart"; st.classList.add("alert"); }
  else if (warn) { st.textContent = warn + " NEAR BAND EDGE"; st.classList.add("warn"); }
  else { st.textContent = "ALL ZONES QUIET"; }
}

function select(p) {
  selected = p;
  $("trace-zone").textContent = p.id + " · " + p.name;
  renderTrace();
  renderCards();
}

function renderCards() { probes.forEach(renderCard); }

/* ---------- controls ---------- */

$("btn-ack").addEventListener("click", function () {
  if (!selected || selected.state !== "alert" || selected.acked) return;
  selected.acked = true;
  addLog("ok", "ACK " + selected.id + " " + selected.name + " - dispatch noted");
  renderTrace();
});

$("btn-mute").addEventListener("click", function () {
  muted = !muted;
  this.setAttribute("aria-pressed", String(muted));
  this.textContent = muted ? "unmute board" : "mute board";
});

/* ---------- clock & tick ---------- */

function shiftName() {
  var h = new Date().getHours();
  if (h < 6) return "night";
  if (h < 14) return "morning";
  if (h < 22) return "afternoon";
  return "night";
}

setInterval(function () {
  $("clock").textContent = hhmmss();
  $("shift").textContent = shiftName();
}, 1000);

var tickFn = function () {
  probes.forEach(function (p) {
    if (Math.random() < 0.03) p.door = !p.door;
    step(p);
    p.ago++;
  });
  renderCards();
  renderTrace();
  renderSummary();
};
setInterval(tickFn, 2000);

/* pre-fill history so traces populate on load */
for (var pi = 0; pi < N; pi++) {
  probes.forEach(function (p) {
    p.temp += (Math.random() - 0.5) * 0.1;
    p.hist.push(p.temp);
  });
}
renderCards();
renderSummary();
addLog("ok", "board E-1 online - " + probes.length + " probes reporting");
