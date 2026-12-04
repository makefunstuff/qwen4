/* THE PASS — review index, filters, article swap. Vanilla JS. */
"use strict";

var REVIEWS = [
{
title:"The taqueria that does not rush",
venue:"Prado",
city:"Old Town",
cuisine:"Taqueria",
band:"$",
critic:"D. Reyes",
score:"4.3",
rubric:[["Plate",4.5],["Room",3.5],["Welcome",4],["Value",5]],
verdict:"Worth a detour. The salsa bord is the reason.",
paras:[
"Prado does not do service with a wink; it does service with a tortilla. The timer is honest: you order, you wait, and the wait is the sound of a comal turning out tortillas forty a day, because making them fresh is the whole business.",
"The al pastor arrives carved to order, pineapple slicing off the spit and onto the bread in the same breath. The salsa borda is thin, to the point of pepita, and it does the work three tables over does with a spoon of sour cream. Pay at the counter, tip in the jar, and leave before the line realises what it is asking for."
]},
{
title:"A bistro that cooks like it means it",
venue:"Vert",
city:"Northgate",
cuisine:"Bistro",
band:"$$$",
critic:"D. Reyes",
score:"3.5",
rubric:[["Plate",4],["Room",3],["Welcome",3.5],["Value",3]],
verdict:"Good, and know it. The bill is the cover charge.",
paras:[
"Vert's kitchen is capable of better than the menu admits, which is the tragedy of this place: a plate of sole meunière that could feed a postcard, served under a dining room that talks too loudly and lights too dim.",
"The wine list is a love letter to growers nobody has heard of yet, and the sommelier will pour you something honest and orange if you let her. But the service splits the difference between eager and unpractised, and the cheque arrives before the check does. Come for the fish, stay for the list, and do not come hungry for a bargain."
]},
,
{
title:"The croissant, three ways",
venue:"Flour & Ash",
city:"Old Town",
cuisine:"Pastry",
band:"$",
critic:"J. Lindqvist",
score:"4.5",
rubric:[["Plate",5],["Room",3.5],["Welcome",4],["Value",4.5]],
verdict:"Worth the six o'clock alarm. The line moves by seven.",
paras:[
"Flour & Ash three ways and the room to prove it: the plain, the almond, and the one they refuse to print on the board because it requires a reservation and a sense of humour. The plain is the test. Lamination you can see in the crumb, a crackle that reads like small thunder, and a centre just set enough to hold the butter in place.",
"The almond is the argument for eating breakfast here; the third is the argument for coming back. Coffee is correct and unsentimental, and the counter staff will answer whether the day's batch is sold out with the seriousness of a weather report. It is, usually, by nine."
]},
{
title:"Fire, and the check",
venue:"Embers",
city:"Airport Strip",
cuisine:"Steakhouse",
band:"$$$'",
critic:"A. Wu",
score:"3.0",
rubric:[["Plate",4],["Room",3.5],["Welcome",2.5],["Value",2]],
verdict:"The fire is the story. The bill is the footnote.",
paras:[
"Embers cooks open-fire with confidence: a mesquite grill that has never apologised, and a ribeye that sears like it means it, salted well and rested properly. The room is a cathedral of brick and noise, and the steak arrives with a clarity of purpose the rest of the menu does not.",
"The check arrives before the coffee does, which is the whole quarrel in one gesture. Add the guacamole you did not order, the bread you did not decline, and the cover for the table beside you, and the total reads like a small error. Order the steak, skip the theatre, and enjoy the fire on its own terms."
]},
{
title:"A noodle house that keeps its own hours",
venue:"Lantern",
city:"Dockside",
cuisine:"Ramen",
band:"$$",
critic:"M. Okafor",
score:"4.0",
rubric:[["Plate",4.5],["Room",4],["Welcome",3.5],["Value",4]],
verdict:"Worth the second visit. And the third.",
paras:[
"Lantern keeps a tsukemen service for people who know what time it is: noodles thick as a argument, broth concentrated enough to need water, and a queue that forms at nine and thins until midnight. The room is twelve stools and a counter, and the noise is the sound of slurping, which is the only review that matters.",
"The second visit is for the egg, marinated the right number of days and cut clean. The third is for the person you bring. Lantern does not take reservations because Lantern does not need you to; the bowl will keep and so will the queue."
]},
{
title:"The table that pours its own wine",
venue:"Cellar",
city:"Northgate",
cuisine:"Bistro",
band:"$$",
critic:"D. Reyes",
score:"3.5",
rubric:[["Plate",3.5],["Room",4],["Welcome",3.5],["Value",3]],
verdict:"Earnest, and not sorry.",
paras:[
"Cellar has no list to hide behind: wine by the glass, by the bottle, and by the the argument of the house, poured by the person who owns it. The bistro plate is capable and unafraid — sole meunière again, but better, and a salade that dressed itself in the bowl rather than after.",
"The room is the good kind of loud: the kind that makes you lean in. Service is warm and half-trained, and the bill is the price of honesty here. You are paying for the pour and the permission to linger."
]
}
];

/* ---------- render ---------- */

function $(id){return document.getElementById(id);}

function dots(n){
  var full=Math.floor(n), half=(n%1)>=0.5?1:0, empty=5-full-half;
  var s=[];
  for(var i=0;i<full;i++)s.push("●");
  if(half)s.push("◐");
  for(var j=0;j<empty;j++)s.push("○");
  return s.join(" ");
}

var filter={cuisine:"All",city:"All"};

function renderFilters(){
  var wrap=$("filters");
  if(!wrap)return;
  wrap.innerHTML="";
  var cuis=["All"],cities=["All"];
  REVIEWS.forEach(function(r){
    if(cuis.indexOf(r.cuisine)<0)cuis.push(r.cuisine);
    if(cities.indexOf(r.city)<0)cities.push(r.city);
  });
  function row(label,values,key){
    var lab=document.createElement("span");
    lab.className="flabel";
    lab.textContent=label;
    wrap.appendChild(lab);
    values.forEach(function(v){
      var b=document.createElement("button");
      b.type="button";
      b.className="fchip"+(filter[key]===v?" fchip--on":"");
      b.textContent=v;
      b.addEventListener("click",function(){
        filter[key]=v;
        renderFilters();
        renderIndex();
      });
      wrap.appendChild(b);
    });
  }
  row("cuisine",cuis,"cuisine");
  row("city",cities,"city");
}

function renderIndex(){
  var list=$("rev-list");
  if(!list)return;
  list.innerHTML="";
  REVIEWS.forEach(function(r,idx){
    if(filter.cuisine!=="All"&&r.cuisine!==filter.cuisine)return;
    if(filter.city!=="All"&&r.city!==filter.city)return;
    var li=document.createElement("li");
    li.className="rev-row";
    li.setAttribute("role","link");
    li.tabIndex=0;
    li.innerHTML=
      "<div><h3>"+r.title+"</h3><p class=\"venue\">"+r.venue+" · "+r.city+" · "+r.cuisine+" · "+r.band+"</p></div>"+
      "<span class=\"rev-score\">"+r.score+" / 5</span>"+
      "<span class=\"rev-critic\">"+r.critic+"</span>";
    li.addEventListener("click",function(){openArticle(idx);});
    li.addEventListener("keydown",function(e){if(e.key==="Enter")openArticle(idx);});
    list.appendChild(li);
  });
}

function openArticle(idx){
  var r=REVIEWS[idx];
  if(!r)return;
  $("index").hidden=true;
  $("article").hidden=false;
  $("art-kicker").textContent="Review · "+r.city+" · "+r.cuisine+" · "+r.band;
  $("art-title").textContent=r.title;
  $("art-byline").textContent="Review by "+r.critic+" · "+r.venue+", "+r.city;
  var body=$("art-body");
  body.innerHTML="";
  r.paras.forEach(function(p){
    var el=document.createElement("p");
    el.textContent=p;
    body.appendChild(el);
  });
  var rub=$("art-rubric");
  rub.innerHTML="";
  r.rubric.forEach(function(pair){
    var div=document.createElement("div");
    div.innerHTML="<dt>"+pair[0]+"</dt><dd>"+dots(pair[1])+"</dd>";
    rub.appendChild(div);
  });
  $("art-verdict").innerHTML="<b>Verdict</b>"+r.verdict;
  window.scrollTo(0,0);
}

$("back").addEventListener("click",function(){
  $("article").hidden=true;
  $("index").hidden=false;
});

renderFilters();
renderIndex();
