/* BACK — retro games marketplace. Vanilla JS, no deps. */
"use strict";

var CATALOG = [
["Chrono Trigger","SNES",1995,"CIB",168,4.2],
["Super Metroid","SNES",1994,"CIB",118,1.1],
["EarthBound","SNES",1995,"COMPLETE",92,-2.0],
["Star Fox","SNES",1993,"CIB",42,0.4],
["Sonic & Knuckles","GENESIS",1994,"CIB",36,0.9],
["Gunstar Heroes","GENESIS",1994,"CIB",88,3.1],
["Nights into Dreams","GENESIS",1997,"MEDIA",24,-0.6],
["Pokemon Silver","GAME BOY",1999,"CIB",112,2.4],
["Tetris","GAME BOY",1989,"LABEL",21,0.2],
["Zelda: Links Awakening","GAME BOY",1991,"COMPLETE",68,1.8],
["Majora's Mask","N64",2000,"CIB",158,-1.2],
["Ocarina of Time","N64",1998,"CIB",62,0.7],
["GoldenEye 007","N64",1997,"MEDIA",22,0.5],
["Metal Gear Solid","PS1",1998,"CIB",92,1.4],
["Final Fantasy IX","PS1",2000,"CIB",46,-0.8],
["Castlevania: SOTN","PS1",1997,"CIB",120,2.9]
];

var GRADES = {SEALED:1,CIB:0.8,COMPLETE:0.6,MEDIA:0.35,LABEL:0.3};
var GRADE_NAME = {SEALED:"sealed",CIB:"complete in box",COMPLETE:"complete, no box",MEDIA:"media only",LABEL:"label good"};
var systemOrder = ["SNES","GENESIS","GAME BOY","N64","PS1"];

var cart = {};
var filter = "ALL";

function $(id){return document.getElementById(id);}
function money(n){return "$" + n.toFixed(2);}

/* ticker */
(function(){
  var run = $("ticker-run");
  if(!run) return;
  var html = "";
  for(var round=0; round<2; round++){
    CATALOG.forEach(function(item){
      var cls = item[5] >= 0 ? "up" : "down";
      var arrow = item[5] >= 0 ? "▲" : "▼";
      html += "<span>" + item[0] + " <b class='" + cls + "'>" + arrow + " " + Math.abs(item[5]).toFixed(1) + "%</b> this wk</span>";
    });
  }
  run.innerHTML = html;
})();

/* stats */
(function(){
  var stock = CATALOG.length;
  var payout = CATALOG.reduce(function(a,it){return a + it[4]*0.55;},0) / CATALOG.length;
  $("stat-stock").textContent = stock + " titles";
  $("stat-payout").textContent = money(Math.round(payout));
  $("stat-paid").textContent = "$4,180";
})();

/* catalog render + filter */
function renderChips(){
  var wrap = $("chips");
  if(!wrap) return;
  var systems = ["ALL"].concat(systemOrder);
  wrap.innerHTML = "";
  systems.forEach(function(sys){
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (sys === filter ? " chip--on" : "");
    b.textContent = sys === "ALL" ? "all" : sys;
    b.addEventListener("click", function(){ filter = sys; renderChips(); renderCatalog(); });
    wrap.appendChild(b);
  });
}

function renderCatalog(){
  var body = $("cat-body");
  if(!body) return;
  body.innerHTML = "";
  CATALOG.forEach(function(item, idx){
    if(filter !== "ALL" && item[1] !== filter) return;
    var tr = document.createElement("tr");
    var delta = item[5];
    var dcls = delta >= 0 ? "up" : "down";
    var arrow = delta >= 0 ? "▲" : "▼";
    tr.innerHTML =
      "<td class='cat-title'>" + item[0] + "</td>" +
      "<td class='cat-sys'>" + item[1] + "</td>" +
      "<td class='cat-sys'>" + item[2] + "</td>" +
      "<td><span class='stamp stamp--" + gradeClass(item[3]) + "'>" + item[3] + "</span></td>" +
      "<td class='num cat-price'>" + money(item[4]) + "</td>" +
      "<td class='num cat-delta'><span class='" + dcls + "'>" + arrow + " " + Math.abs(delta).toFixed(1) + "%</span></td>" +
      "<td><button class='chip add-btn' data-idx='" + idx + "' type='button'>add</button></td>";
    body.appendChild(tr);
  });
  body.querySelectorAll(".add-btn").forEach(function(b){
    b.addEventListener("click", function(){ addToCart(CATALOG[+b.getAttribute("data-idx")]); });
  });
}

function gradeClass(g){
  return {"SEALED":"s","CIB":"c","COMPLETE":"m","MEDIA":"d","LABEL":"l"}[g] || "m";
}

/* cart */
function addToCart(item){
  var key = item[0] + " (" + item[3] + ")";
  if(!cart[key]) cart[key] = {price: item[4], qty: 0};
  cart[key].qty += 1;
  renderCart();
}

function renderCart(){
  var list = $("cart-list");
  if(!list) return;
  list.innerHTML = "";
  var sub = 0, count = 0;
  var keys = Object.keys(cart);
  if(keys.length === 0){
    list.innerHTML = "<li class='cart-empty'>Empty. The catalog's that way.</li>";
  }
  keys.forEach(function(key){
    var it = cart[key];
    sub += it.price * it.qty;
    count += it.qty;
    var li = document.createElement("li");
    var span = document.createElement("span");
    span.textContent = key + "  " + money(it.price * it.qty);
    var rm = document.createElement("button");
    rm.type = "button";
    rm.className = "rm";
    rm.textContent = "remove";
    rm.addEventListener("click", function(){ delete cart[key]; renderCart(); });
    li.appendChild(span);
    li.appendChild(rm);
    list.appendChild(li);
  });
  $("cart-sub").textContent = money(sub);
  $("cart-count").textContent = count;
  $("checkout").disabled = count === 0;
}

$("cart-btn").addEventListener("click", function(){
  var c = $("cart");
  c.hidden = !c.hidden;
});
$("cart-x").addEventListener("click", function(){ $("cart").hidden = true; });
$("checkout").addEventListener("click", function(){
  var btn = this;
  btn.textContent = "Order placed — we ship Fridays";
  btn.disabled = true;
  for(var k in cart) delete cart[k];
  renderCart();
});

/* sell estimator */
function fillEstimator(){
  var sel = $("est-system");
  var list = $("est-list");
  if(!sel || !list) return;
  systemOrder.forEach(function(sys){
    var o = document.createElement("option");
    o.value = sys; o.textContent = sys;
    sel.appendChild(o);
  });
  CATALOG.forEach(function(item){
    var o = document.createElement("option");
    o.value = item[0];
    list.appendChild(o);
  });
}

$("estimate").addEventListener("submit", function(e){
  e.preventDefault();
  var title = $("est-title").value.trim();
  var grade = (function(){var ns=document.querySelectorAll("input[type=radio]");for(var i=0;i<ns.length;i++){if(ns[i].checked)return ns[i].value;}return "0.6";})();
  var mult = parseFloat(grade);
  var match = null;
  var t = title.toLowerCase();
  CATALOG.forEach(function(item){
    if(!match && t && item[0].toLowerCase().indexOf(t) !== -1) match = item;
  });
  var market = match ? match[4] : 25;
  var payout = Math.round(market * mult * 0.55);
  var out = $("payout");
  out.hidden = false;
  out.innerHTML = "Est. payout <b>" + money(payout) + "</b> for a " +
    (match ? match[0] : title || "that title") +
    " (" + GRADE_NAME[gradeKey(mult)] + "). We buy at 55% of market — graded, resold, shipped." +
    "<span class='stamp-line'>offer in inbox</span>";
});

function gradeKey(mult){
  var keys = Object.keys(GRADES);
  for(var i=0;i<keys.length;i++){ if(GRADES[keys[i]] === mult) return keys[i]; }
  return "COMPLETE";
}

/* init */
renderChips();
renderCatalog();
renderCart();
fillEstimator();
