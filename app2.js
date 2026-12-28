/* ----- envie, craquage, jeu ----- */
function openCrave(){
  var left=300;
  modal('<div class="md"><h2>Respire, ça va passer 💪</h2><p class="mute">Inspire 4 s · retiens · expire lentement</p><div class="breath" id="bt">Respire</div><div class="big" id="cd">5:00</div><p style="margin:12px 0" id="tip">'+esc(TIPS[Math.floor(Math.random()*TIPS.length)])+'</p>'+(S.why?'<p class="mute" style="margin-bottom:12px">« '+esc(S.why)+' »</p>':"")+'<button class="btn" data-a="held">✅ J\'ai tenu !</button><button class="btn sec sp" data-a="game">🎮 Me distraire (20 s)</button><button class="btn sec sp" data-a="close">Fermer</button><button class="x sp" data-a="slip" style="font-size:13px;text-decoration:underline">J\'ai craqué</button></div>');
  var ph=0;cvT=setInterval(function(){left=Math.max(0,left-1);var m=Math.floor(left/60),s=left%60;if($("cd"))$("cd").textContent=m+":"+pad(s);ph=(ph+1)%10;if($("bt"))$("bt").textContent=ph<4?"Inspire":ph<6?"Retiens":"Expire";if(left%60===0&&left>0&&$("tip"))$("tip").textContent=TIPS[Math.floor(Math.random()*TIPS.length)]},1000);
}
var pend={t:null,i:3};
function heldStep2(){
  clearInterval(cvT);pend={t:null,i:3};
  modal('<div class="md"><h2>Bravo ! Qu\'est-ce qui l\'a déclenchée ?</h2><p class="mute">Ça t\'aide à repérer tes pièges.</p><div class="chips" id="tr">'+TRIG.map(function(t){return '<button class="chip" data-a="pickt" data-v="'+t[0]+'">'+t[1]+' '+t[2]+'</button>'}).join("")+'</div><p class="mute">Intensité de l\'envie</p><div class="chips" id="in">'+[1,2,3,4,5].map(function(n){return '<button class="chip'+(n===3?" on":"")+'" data-a="picki" data-v="'+n+'">'+n+'</button>'}).join("")+'</div><button class="btn sp" data-a="saveheld">Enregistrer (+15 XP)</button><button class="btn sec sp" data-a="savehelds">Passer</button></div>');
}
function saveHeld(skip){
  S.cravings++;
  if(!skip||pend.t)S.journal.push({ts:Date.now(),t:skip?null:pend.t,i:skip?0:pend.i,held:true});
  else S.journal.push({ts:Date.now(),t:null,i:0,held:true});
  if(S.journal.length>500)S.journal=S.journal.slice(-500);
  save();var t=pend.t;closeModal();burst(["🛡️","✨","💪"]);
  toast("Envie vaincue !",t?(S.plans[t]||DEFPLAN[t]):"+15 XP. Chaque envie surmontée rend la suivante plus faible.");checkAll();render();
}
function openSlip(){
  clearInterval(cvT);
  modal('<div class="md"><h2>Pas de panique 🤍</h2><p class="mute" style="margin:8px 0 16px">Une cigarette n\'efface pas tes progrès : XP, badges et économies restent. Seul le chronomètre repart de zéro, et on retire 1 cigarette évitée.</p><div class="row"><button class="btn sec" data-a="close">Finalement non</button><button class="btn" data-a="slipyes">Repartir</button></div></div>');
}
function doSlip(){var c=calc();S.bankH+=c.streakH;S.slips++;S.quitTs=Date.now();S.journal.push({ts:Date.now(),t:null,i:0,held:false});Object.keys(S.notified).forEach(function(k){if(k[0]==="m")delete S.notified[k]});save();closeModal();toast("On repart","Ce n'est qu'un accroc. Tu gardes tout ce que tu as gagné.");render()}
function openGame(){
  clearInterval(cvT);
  var score=0,tl=20;
  modal('<div class="md"><h2>🎮 Éclate les bulles !</h2><div class="sw"><b>Score : <span id="gs">0</span></b><b>⏱️ <span id="gt">20</span> s</b></div><div class="gm" id="gm"></div><button class="btn sec" data-a="close">Arrêter</button></div>');
  function spawn(){var a=$("gm");if(!a)return;var b=document.createElement("button");b.textContent="💨";b.setAttribute("aria-label","Bulle");b.style.left=(Math.random()*(a.clientWidth-64))+"px";b.style.top=(Math.random()*(a.clientHeight-64))+"px";
    b.onclick=function(){score++;$("gs").textContent=score;b.remove()};a.appendChild(b);setTimeout(function(){b.remove()},1500);
    while(a.children.length>3)a.removeChild(a.firstChild)}
  spawn();gmT.push(setInterval(spawn,600));
  gmT.push(setInterval(function(){tl--;if($("gt"))$("gt").textContent=tl;if(tl<=0){gmT.forEach(function(t){clearInterval(t)});gmT=[];var nb=score>S.best;if(nb){S.best=score;save()}
    modal('<div class="md"><h2>'+(nb?"🏆 Nouveau record !":"Bien joué !")+'</h2><div class="big" style="margin:12px 0">'+score+'</div><p class="mute">Meilleur score : '+S.best+'</p><div class="row sp"><button class="btn sec" data-a="close">Fermer</button><button class="btn" data-a="game">Rejouer</button></div></div>');if(tab==="world")render()}},1000));
}

/* ----- carte à partager, sauvegarde ----- */
function drawCard(){
  var c=calc(),li=lvlOf(xpOf(c)),cv=document.createElement("canvas");cv.width=1080;cv.height=1350;var x=cv.getContext("2d");
  var g=x.createLinearGradient(0,0,1080,1350);g.addColorStop(0,"#1f9d82");g.addColorStop(1,"#0f5a4b");x.fillStyle=g;x.fillRect(0,0,1080,1350);
  x.fillStyle="rgba(255,255,255,.08)";x.beginPath();x.arc(900,200,260,0,6.283);x.fill();x.beginPath();x.arc(120,1200,300,0,6.283);x.fill();
  x.textAlign="center";x.fillStyle="#fff";x.font="700 44px system-ui,sans-serif";x.fillText("🌬️ Souffle"+(S.name?" · "+S.name:""),540,150);
  var d=Math.floor(c.streakH/24);x.font="800 300px system-ui,sans-serif";x.fillText(d>=1?String(d):String(Math.floor(c.streakH)),540,560);
  x.font="700 64px system-ui,sans-serif";x.fillText(d>=1?(d>1?"jours":"jour")+" sans fumer":"heures sans fumer",540,650);
  x.font="800 150px system-ui,sans-serif";x.fillText(LEVELS[li][2],540,880);
  x.font="700 52px system-ui,sans-serif";x.fillText("Niveau "+(li+1)+" · "+LEVELS[li][1],540,960);
  x.font="600 54px system-ui,sans-serif";x.fillText("🚭 "+num(c.avoided)+" cigarettes évitées",540,1100);x.fillText("💶 "+eur(c.money)+" économisés",540,1180);
  x.font="500 34px system-ui,sans-serif";x.fillStyle="rgba(255,255,255,.75)";x.fillText("Chaque heure compte.",540,1280);
  return cv;
}
function openCard(){
  var cv=drawCard(),url=cv.toDataURL("image/png");
  modal('<div class="md"><h2>Ta carte</h2><img alt="Carte de progression" src="'+url+'" style="width:100%;border-radius:16px;margin:10px 0"><div class="row"><button class="btn" data-a="savecard">Enregistrer</button><button class="btn sec" data-a="close">Fermer</button></div><p class="mute sp">Sinon, appuie longuement sur l\'image.</p></div>');
  window._card=cv;
}
function openImport(){modal('<div class="md"><h2>Restaurer une sauvegarde</h2><textarea id="imp" rows="6" placeholder="Colle ici le contenu de ta sauvegarde" style="width:100%;margin:10px 0;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--bg)"></textarea><p class="err" id="imp_e"></p><div class="row"><button class="btn sec" data-a="close">Annuler</button><button class="btn" data-a="doimport">Restaurer</button></div></div>')}
function doImport(){
  try{var o=migrate(JSON.parse($("imp").value));if(!o||!(o.quitTs>0)||!(o.perDay>0))throw 0;S=o;save();closeModal();tab="home";render();toast("Restauré","Tes données sont de retour.")}catch(e){$("imp_e").textContent="Ce contenu n'est pas une sauvegarde valide."}
}

/* ----- progression et notifications ----- */
function completeGoal(g){if(!g||g.done)return;g.done=true;save();burst(["🎉","🎯","⭐"]);notify("🎯 Objectif atteint !",gTitle(g)+(g.reward?" · Récompense : "+g.reward:"")+" (+40 XP)")}
function checkAll(){
  var c=calc(),m=c.streakH*60,ch=false;
  MILES.forEach(function(x){if(m>=x[0]&&!S.notified["m"+x[0]]){S.notified["m"+x[0]]=1;ch=true;notify(x[3]+" "+x[1]+" sans fumer",x[2])}});
  BADGES.forEach(function(b){if(!S.badges[b[0]]&&b[3](c)){S.badges[b[0]]=Date.now();ch=true;burst([b[2],"✨"]);notify("🏅 Nouveau badge : "+b[1],"+10 XP")}});
  S.goals.forEach(function(g){if(!g.done&&g.type!=="custom"&&goalVal(g,c)>=g.target){completeGoal(g);ch=true}});
  var t=hhmm(),d=todayStr();
  if(S.rem.on){
    if(t>=S.rem.morning&&S.rem.lastM!==d){S.rem.lastM=d;ch=true;var p=dailyPicks(Date.now())[0];notify("☀️ Bonjour"+(S.name?" "+S.name:""),"Déjà "+Math.floor(c.streakH/24)+" jour(s) sans fumer et "+eur(c.money)+" économisés. Défi du jour : "+p[2]+".")}
    if(t>=S.rem.evening&&S.rem.lastE!==d){S.rem.lastE=d;ch=true;notify("🌙 Bilan du jour","Tu as évité "+num(c.avoided)+" cigarettes au total. Pense à noter ton humeur et ton sommeil.")}
  }
  if(S.rem.risk){var nx=new Date(Date.now()+15*6e4),hh=nx.getHours(),rk=riskHours();
    if(rk.indexOf(hh)>=0){var k="r"+dkey(Date.now())+"-"+hh;if(!S.notified[k]){S.notified[k]=1;ch=true;notify("⚠️ Moment à risque vers "+hh+"h","D'habitude tu as une envie à cette heure. Prépare ton plan : respire, bois de l'eau, bouge.")}}}
  if(ch)save();
  return ch;
}
var lastLvl=-1;
function tick(){
  if(!S)return;
  var c=calc();
  if($("tm")){$("tm").textContent=fmtDur(c.streakH);if($("s_av"))$("s_av").textContent=num(c.avoided);if($("s_mo"))$("s_mo").textContent=eur(c.money);if($("s_li"))$("s_li").textContent=fmtMin(c.lifeMin)}
  var li=lvlOf(xpOf(c));if(lastLvl>=0&&li>lastLvl){burst([LEVELS[li][2],"⭐"]);notify("⬆️ Niveau "+(li+1)+" !","Tu deviens : "+LEVELS[li][1])}lastLvl=li;
  var ch=checkAll(),ae=document.activeElement;
  if(ch&&!document.querySelector(".ov")&&!(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)))render();
}

/* ----- événements ----- */
function addOnce(){}
document.addEventListener("click",function(e){
  var el=e.target.closest("[data-a]");if(!el)return;
  var a=el.getAttribute("data-a"),v=el.getAttribute("data-v");
  if(a==="onboard")return doOnboard();
  if(a==="importopen")return openImport();
  if(a==="doimport")return doImport();
  if(a==="close")return closeModal();
  if(!S)return;
  var key=dkey(Date.now()),i;
  switch(a){
    case"tab":tab=v;render();window.scrollTo(0,0);break;
    case"crave":openCrave();break;
    case"held":heldStep2();break;
    case"pickt":pend.t=v;document.querySelectorAll("#tr .chip").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-v")===v)});break;
    case"picki":pend.i=+v;document.querySelectorAll("#in .chip").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-v")===v)});break;
    case"saveheld":saveHeld(false);break;
    case"savehelds":saveHeld(true);break;
    case"slip":openSlip();break;
    case"slipyes":doSlip();break;
    case"game":openGame();break;
    case"mood":S.checkins[key]=S.checkins[key]||{};S.checkins[key].mood=+v;save();checkAll();render();break;
    case"savesleep":var sv=parseFloat($("sl").value.replace(",","."));if(!(sv>=0&&sv<=14)){toast("Valeur invalide","Entre un nombre d'heures entre 0 et 14.");break}S.checkins[key]=S.checkins[key]||{};S.checkins[key].sleep=sv;save();checkAll();render();toast("Sommeil enregistré",sv+" h");break;
    case"nrtplus":S.nrt.log[key]=(S.nrt.log[key]||0)+1;save();render();break;
    case"nrtminus":S.nrt.log[key]=Math.max(0,(S.nrt.log[key]||0)-1);save();render();break;
    case"nrtsave":var ns=+$("nrt_s").value,nd=+$("nrt_d").value;if(!(ns>=1&&nd>=1)){toast("Valeurs invalides","Vérifie les nombres.");break}S.nrt.product=$("nrt_p").value.trim();S.nrt.start=Math.round(ns);S.nrt.stepDays=Math.round(nd);S.nrt.startTs=Date.now();save();render();toast("Plan enregistré","Le palier baissera tous les "+S.nrt.stepDays+" jours.");break;
    case"ch":var l=S.ch[key]=S.ch[key]||[];i=l.indexOf(v);if(i>=0)l.splice(i,1);else{l.push(v);burst(["✨","💪"])}save();checkAll();render();break;
    case"claimwk":var wk=weeklyCur();if(wk[2]()>=wk[1]&&!S.wk[weekId()]){S.wk[weekId()]=1;save();burst(["📅","🎉","⭐"]);toast("Défi hebdo réussi !","+40 XP");checkAll();render()}break;
    case"goaladd":var t=$("g_t").value,n=+$("g_n").value,lb=$("g_l").value.trim(),rw=$("g_r").value.trim();if(t==="custom"){if(!lb){$("g_e").textContent="Décris ton objectif.";break}}else if(!(n>0)){$("g_e").textContent="Saisis une valeur positive.";break}S.goals.push({id:Date.now(),type:t,target:n,label:lb,reward:rw,done:false});save();checkAll();render();break;
    case"goaldel":S.goals.splice(+v,1);save();render();break;
    case"goalchk":completeGoal(S.goals[+v]);render();break;
    case"wishsug":$("w_l").value=WISHES[+v][0];$("w_c").value=WISHES[+v][1];break;
    case"wishadd":var wl=$("w_l").value.trim(),wc=+$("w_c").value;if(!wl||!(wc>0)){$("w_e").textContent="Indique un nom et un prix.";break}S.wish.push({id:Date.now(),label:wl,cost:wc,got:false});save();render();break;
    case"wishdel":S.wish.splice(+v,1);save();render();break;
    case"wishget":var w=S.wish[+v];if(w&&!w.got&&availMoney(calc())>=w.cost){w.got=true;save();burst(["🎁","🎉","💶"]);toast("Profites-en !","Tu l'as mérité : "+w.label);checkAll();render()}break;
    case"askperm":askPerm();break;
    case"test":notify("🌬️ Souffle","Test réussi : tes notifications fonctionnent.");break;
    case"savedata":var a1=+$("p_pd").value,b1=+$("p_pp").value,c1=+$("p_ps").value;if(!(a1>0&&b1>0&&c1>0)){toast("Valeurs invalides","Vérifie les nombres.");break}S.perDay=a1;S.packPrice=b1;S.packSize=c1;S.why=$("p_why").value.trim();save();toast("Enregistré","Tes statistiques sont recalculées.");break;
    case"copymsg":S.support.name=$("sp_n").value.trim();save();copyText(supportMsg());break;
    case"copycode":copyText(tgCode());break;
    case"card":openCard();break;
    case"savecard":if(window._card)window._card.toBlob(function(b){if(b)saveFile("souffle-progression.png",b)},"image/png");break;
    case"export":saveFile("souffle-sauvegarde.json",JSON.stringify(S));break;
    case"reset":modal('<div class="md"><h2>Tout effacer ?</h2><p class="mute" style="margin:8px 0 16px">Ta progression, tes badges, ton journal et tes objectifs seront supprimés.</p><div class="row"><button class="btn sec" data-a="close">Annuler</button><button class="btn bad" data-a="resetyes">Effacer</button></div></div>');break;
    case"resetyes":S=null;MEM=null;try{localStorage.removeItem(KEY)}catch(x){}try{if(syncDoc&&syncReady)syncDoc.set({ts:Date.now(),json:"null"})}catch(x){}closeModal();render();break;
  }
});
document.addEventListener("change",function(e){
  var t=e.target,id=t.id;if(!S||!id&&!t.getAttribute("data-c"))return;
  if(id==="r_on"){S.rem.on=t.checked;if(t.checked){var n=hhmm();if(n>=S.rem.morning)S.rem.lastM=todayStr();if(n>=S.rem.evening)S.rem.lastE=todayStr();askPerm()}save()}
  else if(id==="r_m"){S.rem.morning=t.value||"08:30";S.rem.lastM="";save()}
  else if(id==="r_e"){S.rem.evening=t.value||"20:00";S.rem.lastE="";save()}
  else if(id==="r_risk"){S.rem.risk=t.checked;save();if(t.checked)askPerm()}
  else if(id==="nrt_on"){S.nrt.on=t.checked;if(t.checked)S.nrt.startTs=Date.now();save();render()}
  else if(t.getAttribute("data-c")==="plan"){S.plans[t.getAttribute("data-v")]=t.value.trim()||DEFPLAN[t.getAttribute("data-v")];save()}
  else if(t.getAttribute("data-c")==="gtype"){var cu=t.value==="custom";$("g_nw").style.display=cu?"none":"block";$("g_lw").style.display=cu?"block":"none"}
  else if(id==="sp_n"){S.support.name=t.value.trim();save();var wa=$("wa");if(wa)wa.href="https://wa.me/?text="+encodeURIComponent(supportMsg())}
});
function askPerm(){try{if("Notification" in window&&Notification.permission==="default"){var p=Notification.requestPermission();if(p&&p.then)p.then(function(){if($("r_st"))$("r_st").textContent="Autorisation système : "+Notification.permission})}else if($("r_st")&&"Notification" in window)$("r_st").textContent="Autorisation système : "+Notification.permission}catch(e){toast("Autorisation indisponible","Les messages s'afficheront dans l'appli.")}}

render();
if(S)lastLvl=lvlOf(xpOf(calc()));
setInterval(tick,1000);
initSync();
