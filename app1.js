"use strict";
var KEY="souffle_v1",MEM=null,syncDoc=null,syncReady=false,syncTimer=null,syncMsg="en attente";
function load(){try{var r=localStorage.getItem(KEY);return r?JSON.parse(r):null}catch(e){return MEM}}
function migrate(s){
  if(!s||typeof s!=="object")return null;
  var d={journal:[],plans:{},checkins:{},nrt:{on:false,product:"",start:8,stepDays:7,startTs:Date.now(),log:{}},ch:{},wk:{},wish:[],support:{name:""},best:0,updatedAt:0,goals:[],badges:{},notified:{},cravings:0,slips:0,bankH:0,why:"",name:""};
  Object.keys(d).forEach(function(k){if(s[k]===undefined)s[k]=d[k]});
  s.rem=s.rem||{};var r={on:false,morning:"08:30",evening:"20:00",lastM:"",lastE:"",risk:false};Object.keys(r).forEach(function(k){if(s.rem[k]===undefined)s.rem[k]=r[k]});
  return s;
}
var S=migrate(load()),tab="home";
function save(){
  if(S)S.updatedAt=Date.now();
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){MEM=S}
  pushSoon();
}
function pushSoon(){
  if(!syncDoc||!syncReady||!S)return;
  clearTimeout(syncTimer);
  syncTimer=setTimeout(function(){try{syncDoc.set({ts:S.updatedAt,json:JSON.stringify(S)}).then(function(){syncMsg="synchronisé"},function(){syncMsg="erreur d'envoi"})}catch(e){}},3000);
}
function initSync(){
  if(typeof claude==="undefined"||!claude.use)return;
  Promise.all([claude.use("db"),claude.use("user")]).then(function(r){
    var db=r[0],user=r[1];if(!db||!user){syncMsg="indisponible ici";return}
    return user.id().then(function(id){
      syncDoc=db.doc("data/users/"+id+"/souffle");
      return syncDoc.get().then(function(snap){
        if(snap.metadata&&snap.metadata.fromCache){syncMsg="en attente du réseau";return}
        syncReady=true;
        if(snap.exists){
          var rd=snap.data();
          if(rd.json==="null"){if(S&&S.updatedAt<=rd.ts){S=null;try{localStorage.removeItem(KEY)}catch(e){}render()}else pushSoon();syncMsg="synchronisé";return}
          if(!S||rd.ts>(S.updatedAt||0)){var n=migrate(JSON.parse(rd.json));if(n){S=n;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){MEM=S}render();toast("Synchronisé","Données récupérées depuis ton compte.")}}
          else pushSoon();
        }else if(S)pushSoon();
        syncMsg="synchronisé";
      });
    });
  }).catch(function(){syncMsg="indisponible ici"});
}

var LEVELS=[[0,"Graine","🌱"],[20,"Pousse","🌿"],[60,"Bourgeon","🍃"],[150,"Jeune arbre","🌳"],[300,"Souffle libre","🌬️"],[600,"Marathonien","🏃"],[1000,"Phénix","🔥"],[1600,"Sage","🧘"],[2500,"Légende","👑"],[4000,"Libre","🕊️"]];
var MILES=[[20,"20 minutes","Ton pouls et ta tension se normalisent.","❤️"],[480,"8 heures","Le monoxyde de carbone baisse, l'oxygène remonte dans le sang.","🫁"],[1440,"24 heures","Le CO a quitté ton sang. Première journée gagnée !","🌅"],[2880,"48 heures","Le goût et l'odorat commencent à revenir.","👃"],[20160,"2 semaines","Circulation et souffle s'améliorent.","🚶"],[43200,"1 mois","La toux et l'essoufflement diminuent.","🏃"],[129600,"3 mois","La fonction pulmonaire est nettement meilleure.","🌬️"],[525600,"1 an","Le risque cardiaque lié au tabac est environ divisé par deux.","🏆"]];
var BADGES=[["j1","Premier jour","🥇",function(c){return c.totalH>=24}],["j3","3 jours","🔥",function(c){return c.totalH>=72}],["j7","1 semaine","🚀",function(c){return c.totalH>=168}],["j30","1 mois","🏅",function(c){return c.totalH>=720}],["c50","50 évitées","🚭",function(c){return c.avoided>=50}],["c100","100 évitées","💯",function(c){return c.avoided>=100}],["e50","50 € gardés","💶",function(c){return c.money>=50}],["e10","10 envies vaincues","🛡️",function(){return S.cravings>=10}],["g1","Objectif atteint","🎯",function(){return doneGoals()>=1}],["w1","Défi hebdo","📅",function(){return Object.keys(S.wk).length>=1}],["n10","Journal de 10","📖",function(){return S.journal.length>=10}],["m7","7 humeurs notées","😊",function(){return Object.keys(S.checkins).length>=7}],["t1","Cadeau mérité","🎁",function(){return S.wish.some(function(w){return w.got})}]];
var TIPS=["Bois un grand verre d'eau, lentement.","Marche 5 minutes : change de pièce ou sors prendre l'air.","Une envie dure rarement plus de 5 minutes. Tu l'as déjà vaincue avant.","Mâche un chewing-gum ou croque une carotte.","Écris ou dis à voix haute pourquoi tu as arrêté.","Appelle ou écris à quelqu'un, même pour un mot.","Lave-toi les dents : l'envie passe souvent."];
var TRIG=[["cafe","☕","Café"],["repas","🍽️","Après repas"],["stress","😣","Stress"],["pause","🚬","Pause"],["soiree","🍻","Soirée / alcool"],["ennui","🥱","Ennui"],["route","🚗","Conduite"],["autre","❓","Autre"]];
var DEFPLAN={cafe:"Je prends mon café ailleurs ou je passe au thé pendant 2 semaines.",repas:"Je me lève de table tout de suite et je me brosse les dents.",stress:"10 respirations lentes, puis je marche 5 minutes.",pause:"Mains occupées : eau, chewing-gum, message à un proche.",soiree:"Verre d'eau à la main, je préviens mes amis que j'ai arrêté.",ennui:"J'ai 3 petites actions prêtes : appeler, ranger, marcher.",route:"Chewing-gum à portée de main et musique que j'aime.",autre:"Je respire 10 fois et je note ce qui s'est passé."};
var DAILY=[["eau","💧","Boire 6 verres d'eau"],["marche","🚶","Marcher 15 minutes"],["resp","🌬️","Faire 2 minutes de respiration"],["fruit","🍎","Manger un fruit ou une carotte à la place d'une pause clope"],["sport","💪","Faire 10 pompes ou squats"],["ami","📞","Parler à quelqu'un de ton arrêt"],["raison","💬","Relire ta raison d'arrêter"],["air","🌳","Prendre l'air 10 minutes"],["range","🧹","Nettoyer un endroit où tu fumais"],["sommeil","😴","Te coucher à une heure raisonnable"],["gum","🍬","Garder un chewing-gum dans la poche"],["fier","🎉","Noter une chose dont tu es fier aujourd'hui"]];
var WEEKLY=[["Surmonter 4 envies cette semaine",4,function(){return heldWeek()}],["Noter ton humeur 5 jours cette semaine",5,function(){return moodDaysWeek()}],["Valider 8 défis du jour cette semaine",8,function(){return chWeek()}]];
var WISHES=[["Un ciné",12],["Un resto",40],["Une journée détente",60],["Un week-end",200]];
var GT={streak:"Jours sans fumer",money:"Euros économisés",cigs:"Cigarettes évitées",cravings:"Envies surmontées",custom:"Objectif libre (je le coche moi-même)"};

function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function $(id){return document.getElementById(id)}
function pad(n){return String(n).padStart(2,"0")}
function dkey(ts){var d=new Date(ts);return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
function todayStr(){var d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()}
function hhmm(){var d=new Date();return pad(d.getHours())+":"+pad(d.getMinutes())}
function localInput(ts){var d=new Date(ts-new Date(ts).getTimezoneOffset()*6e4);return d.toISOString().slice(0,16)}
function weekStart(ts){var d=new Date(ts);d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime()}
function hash(s){var x=0;for(var i=0;i<s.length;i++)x=(x*31+s.charCodeAt(i))>>>0;return x}
function nowH(){return (Date.now()-S.quitTs)/36e5}
function doneGoals(){return S.goals.filter(function(g){return g.done}).length}
function calc(){var sh=Math.max(0,nowH()),tot=S.bankH+sh,av=Math.max(0,tot/24*S.perDay-S.slips);return{streakH:sh,totalH:tot,avoided:av,money:av/S.packSize*S.packPrice,lifeMin:av*11}}
function chTotal(){var n=0;Object.keys(S.ch).forEach(function(k){n+=S.ch[k].length});return n}
function xpOf(c){return Math.floor(c.totalH)+S.cravings*15+doneGoals()*40+Object.keys(S.badges).length*10+chTotal()*10+Object.keys(S.wk).length*40}
function lvlOf(xp){var i=0;for(var k=0;k<LEVELS.length;k++)if(xp>=LEVELS[k][0])i=k;return i}
function fmtDur(h){var s=Math.floor(h*3600),d=Math.floor(s/86400),hh=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),ss=s%60;return (d?d+"j ":"")+pad(hh)+"h "+pad(m)+"m "+pad(ss)+"s"}
function fmtMin(m){m=Math.round(m);if(m<60)return m+" min";var h=Math.floor(m/60);if(h<48)return h+" h "+(m%60)+" min";return Math.floor(h/24)+" j "+(h%24)+" h"}
function eur(n){return n.toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" €"}
function num(n){return Math.floor(n).toLocaleString("fr-FR")}
function trigLabel(k){for(var i=0;i<TRIG.length;i++)if(TRIG[i][0]===k)return TRIG[i][1]+" "+TRIG[i][2];return "—"}

/* ----- logique : défis, journal, substituts, risques ----- */
function dailyPicks(ts){var k=dkey(ts),s=hash(k)%DAILY.length;return [DAILY[s],DAILY[(s+5)%DAILY.length],DAILY[(s+9)%DAILY.length]]}
function heldWeek(){var w=weekStart(Date.now());return S.journal.filter(function(j){return j.held&&j.ts>=w}).length}
function moodDaysWeek(){var w=dkey(weekStart(Date.now()));return Object.keys(S.checkins).filter(function(k){return k>=w&&S.checkins[k].mood}).length}
function chWeek(){var w=dkey(weekStart(Date.now())),n=0;Object.keys(S.ch).forEach(function(k){if(k>=w)n+=S.ch[k].length});return n}
function weeklyCur(){var i=Math.floor(weekStart(Date.now())/6048e5)%WEEKLY.length;return WEEKLY[i]}
function weekId(){return dkey(weekStart(Date.now()))}
function nrtAllow(){var n=S.nrt;if(!n.on)return 0;return Math.max(0,n.start-Math.floor((Date.now()-n.startTs)/(n.stepDays*864e5)))}
function nrtToday(){return S.nrt.log[dkey(Date.now())]||0}
function riskHours(){var by={};S.journal.forEach(function(j){var h=new Date(j.ts).getHours();by[h]=(by[h]||0)+1});return Object.keys(by).filter(function(h){return by[h]>=2}).sort(function(a,b){return by[b]-by[a]}).slice(0,3).map(Number)}
function sleepInsight(){
  var lo=[],hi=[];
  Object.keys(S.checkins).forEach(function(k){var c=S.checkins[k];if(typeof c.sleep!=="number")return;var n=S.journal.filter(function(j){return dkey(j.ts)===k}).length;(c.sleep<6?lo:hi).push(n)});
  if(lo.length<2||hi.length<2)return "";
  function av(a){return a.reduce(function(x,y){return x+y},0)/a.length}
  return "Les jours où tu dors moins de 6 h, tu notes en moyenne "+av(lo).toFixed(1).replace(".",",")+" envie(s), contre "+av(hi).toFixed(1).replace(".",",")+" quand tu dors mieux.";
}

/* ----- retours visuels ----- */
function toast(t,b){var e=document.createElement("div");e.className="toast";e.innerHTML="<b>"+esc(t)+"</b>"+esc(b||"");$("toasts").appendChild(e);setTimeout(function(){e.remove()},5500)}
function notify(t,b){toast(t,b);try{if("Notification" in window&&Notification.permission==="granted")new Notification(t,{body:b})}catch(e){}}
function burst(em){for(var i=0;i<14;i++){var p=document.createElement("div");p.className="pop";p.textContent=em[i%em.length];p.style.left=(10+Math.random()*80)+"%";p.style.top=(55+Math.random()*25)+"%";p.style.animationDelay=(Math.random()*.4)+"s";document.body.appendChild(p);setTimeout(function(q){q.remove()}.bind(null,p),2000)}}
function modal(h){$("modal").innerHTML='<div class="ov">'+h+'</div>'}
var cvT=null,gmT=[];
function closeModal(){$("modal").innerHTML="";clearInterval(cvT);gmT.forEach(function(t){clearInterval(t);clearTimeout(t)});gmT=[]}
function copyText(t){
  function fb(){modal('<div class="md"><h2>Copie ce texte</h2><textarea id="cp" readonly rows="7" style="width:100%;margin:10px 0;padding:10px;border-radius:12px;border:1px solid var(--line);background:var(--bg)">'+esc(t)+'</textarea><button class="btn" data-a="close">Fermer</button></div>');var e=$("cp");if(e){e.focus();e.select()}}
  try{navigator.clipboard.writeText(t).then(function(){toast("Copié","C'est dans ton presse-papiers.")},fb)}catch(e){fb()}
}
function saveFile(name,data,fallbackTitle){
  if(typeof claude==="undefined"||!claude.use){
    try{var b=(data instanceof Blob)?data:new Blob([typeof data==="string"?data:JSON.stringify(data)],{type:"text/plain"});var u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000);toast("Enregistré",name)}
    catch(e){if(typeof data==="string")copyText(data);else toast("Enregistrement indisponible","Appuie longuement sur l'image pour l'enregistrer.")}
    return}
  claude.use("downloads").then(function(d){
    if(!d){if(typeof data==="string")copyText(data);else toast("Enregistrement indisponible","Appuie longuement sur l'image pour l'enregistrer.");return}
    d.save({filename:name,data:data}).then(function(){toast("Enregistré",name)},function(e){if(!e||e.code!=="declined")toast("Impossible d'enregistrer",(e&&e.message)||"Réessaie.")});
  });
}

/* ----- onboarding ----- */
function renderOnboard(){
  $("nav").style.display="none";
  $("app").innerHTML='<div class="card"><h1>🌬️ Souffle</h1><p class="mute" style="margin-top:6px">Chaque heure sans tabac te fait gagner de l\'expérience. Dis-moi deux ou trois choses pour calculer tes progrès.</p></div>'+
  '<div class="card"><label class="field"><span>Ton prénom</span><input id="o_name" maxlength="30" autocomplete="given-name"></label>'+
  '<label class="field"><span>Cigarettes fumées par jour (avant)</span><input id="o_pd" type="number" inputmode="numeric" min="1" max="100" value="15"></label>'+
  '<div class="row"><label class="field"><span>Prix du paquet (€)</span><input id="o_pp" type="number" inputmode="decimal" min="1" step="0.1" value="12"></label>'+
  '<label class="field"><span>Cigarettes / paquet</span><input id="o_ps" type="number" inputmode="numeric" min="1" value="20"></label></div>'+
  '<label class="field"><span>Dernière cigarette (date et heure)</span><input id="o_dt" type="datetime-local" value="'+localInput(Date.now())+'"></label>'+
  '<label class="field"><span>Ta raison d\'arrêter (elle s\'affichera dans les moments difficiles)</span><input id="o_why" maxlength="120" placeholder="Ex. : courir sans être essoufflé"></label>'+
  '<p class="err" id="o_err"></p><button class="btn" data-a="onboard">C\'est parti 🚀</button>'+
  '<button class="btn sec sp" data-a="importopen">J\'ai déjà une sauvegarde</button></div>';
}
function doOnboard(){
  var pd=+$("o_pd").value,pp=+$("o_pp").value,ps=+$("o_ps").value,ts=new Date($("o_dt").value).getTime();
  if(!(pd>0&&pp>0&&ps>0)){$("o_err").textContent="Vérifie les nombres saisis.";return}
  if(!ts||ts>Date.now()+6e4){$("o_err").textContent="La date doit être maintenant ou dans le passé.";return}
  S=migrate({name:$("o_name").value.trim(),perDay:pd,packPrice:pp,packSize:ps,quitTs:ts,why:$("o_why").value.trim()});
  S.nrt.startTs=Date.now();
  var m=(Date.now()-ts)/6e4;MILES.forEach(function(x){if(m>=x[0])S.notified["m"+x[0]]=1});
  var c=calc();BADGES.forEach(function(b){if(b[3](c))S.badges[b[0]]=Date.now()});
  save();tab="home";render();
}

/* ----- écrans ----- */
function nextMile(c){var m=c.streakH*60;for(var i=0;i<MILES.length;i++)if(m<MILES[i][0])return MILES[i];return null}
function availMoney(c){var sp=0;S.wish.forEach(function(w){if(w.got)sp+=w.cost});return Math.max(0,c.money-sp)}
function homeHTML(){
  var c=calc(),xp=xpOf(c),li=lvlOf(xp),L=LEVELS[li],N=LEVELS[li+1],pct=N?Math.round((xp-L[0])/(N[0]-L[0])*100):100,nm=nextMile(c);
  var h='<div class="card hero"><div class="mute" style="color:#d6f5ec">'+(S.name?"Salut "+esc(S.name)+" !":"Salut !")+' Sans fumer depuis</div><div class="timer" id="tm">'+fmtDur(c.streakH)+'</div>'+
  '<div class="av">'+L[2]+'</div><div class="lv">Niv. '+(li+1)+' · '+L[1]+'</div><div class="bar"><i style="width:'+pct+'%"></i></div>'+
  '<div style="font-size:13px;color:#d6f5ec">'+num(xp)+" XP"+(N?" · prochain niveau à "+N[0]+" XP":" · niveau maximum !")+'</div></div>';
  h+='<div class="grid"><div class="stat"><span class="mute">🚭 Cigarettes évitées</span><b id="s_av">'+num(c.avoided)+'</b></div><div class="stat"><span class="mute">💶 Économisé</span><b id="s_mo">'+eur(c.money)+'</b></div><div class="stat"><span class="mute">⏳ Vie regagnée*</span><b id="s_li">'+fmtMin(c.lifeMin)+'</b></div><div class="stat"><span class="mute">🛡️ Envies vaincues</span><b>'+S.cravings+'</b></div></div>';
  var picks=dailyPicks(Date.now()),dn=(S.ch[dkey(Date.now())]||[]).length,ci=S.checkins[dkey(Date.now())];
  h+='<div class="card"><h2>📌 Aujourd\'hui</h2><div class="sw"><span>Défis du jour</span><b>'+dn+' / 3</b></div><div class="sw"><span>Humeur et sommeil</span><b>'+(ci?"✓ noté":"à noter")+'</b></div>'+
  (S.nrt.on?'<div class="sw"><span>Substituts</span><b>'+nrtToday()+' / '+nrtAllow()+'</b></div>':"")+
  '<div class="row sp"><button class="btn sec sm" data-a="tab" data-v="play">Défis</button><button class="btn sec sm" data-a="tab" data-v="track">Suivi</button></div></div>';
  var w=S.wish.filter(function(x){return !x.got}).sort(function(a,b){return a.cost-b.cost})[0];
  if(w){var av=availMoney(c);h+='<div class="card"><h2>🎁 '+esc(w.label)+'</h2><div class="bar dk"><i style="width:'+Math.min(100,av/w.cost*100).toFixed(1)+'%"></i></div><p class="mute">'+eur(Math.min(av,w.cost))+' / '+eur(w.cost)+'</p></div>'}
  if(nm){var left=(nm[0]-c.streakH*60);h+='<div class="card"><h2>'+nm[3]+' Prochain repère : '+nm[1]+'</h2><p class="mute">'+esc(nm[2])+'</p><div class="bar dk"><i style="width:'+Math.min(100,c.streakH*60/nm[0]*100).toFixed(1)+'%"></i></div><p class="mute">Dans '+fmtMin(left)+'</p></div>'}
  if(S.why)h+='<div class="card"><h2>💬 Ta raison</h2><p>« '+esc(S.why)+' »</p></div>';
  h+='<p class="mute" style="text-align:center">*Estimation indicative : environ 11 min par cigarette évitée.</p><button class="fab" data-a="crave">🚨 J\'ai une envie</button>';
  return h;
}
function chart14(){
  var days=[],i;for(i=13;i>=0;i--)days.push(Date.now()-i*864e5);
  var svg='<svg class="ch" viewBox="0 0 304 124" role="img" aria-label="Humeur et sommeil sur 14 jours">',pts=[];
  days.forEach(function(ts,k){var key=dkey(ts),c=S.checkins[key],x=12+k*21;
    if(c&&typeof c.sleep==="number"){var hh=Math.min(10,c.sleep)/10*90;svg+='<rect x="'+(x-7)+'" y="'+(100-hh)+'" width="14" height="'+hh+'" rx="4" style="fill:var(--pri);opacity:.35"/>'}
    if(c&&c.mood){var y=100-(c.mood-1)*22;pts.push(x+","+y)}
    svg+='<text x="'+x+'" y="116" font-size="8" text-anchor="middle" style="fill:var(--mute)">'+new Date(ts).getDate()+'</text>'});
  if(pts.length>1)svg+='<polyline points="'+pts.join(" ")+'" style="fill:none;stroke:var(--acc);stroke-width:2.5"/>';
  pts.forEach(function(p){var a=p.split(",");svg+='<circle cx="'+a[0]+'" cy="'+a[1]+'" r="4" style="fill:var(--acc)"/>'});
  return svg+'</svg><p class="mute">Barres : heures de sommeil · Points : humeur (1 à 5)</p>';
}
function trackHTML(){
  var key=dkey(Date.now()),ci=S.checkins[key]||{},h='<div class="card"><h1>📊 Suivi</h1></div>';
  h+='<div class="card"><h2>Comment ça va aujourd\'hui ?</h2><div class="moods">'+["😞","😕","😐","🙂","😄"].map(function(e,i){return '<button data-a="mood" data-v="'+(i+1)+'" class="'+(ci.mood===i+1?"on":"")+'">'+e+'</button>'}).join("")+'</div>'+
  '<label class="field"><span>Heures de sommeil cette nuit</span><input id="sl" type="number" inputmode="decimal" min="0" max="14" step="0.5" value="'+(typeof ci.sleep==="number"?ci.sleep:"")+'" placeholder="7,5"></label><button class="btn sec" data-a="savesleep">Enregistrer le sommeil</button></div>';
  h+='<div class="card"><h2>14 derniers jours</h2>'+chart14()+(sleepInsight()?'<p style="margin-top:8px">💡 '+esc(sleepInsight())+'</p>':"")+'</div>';
  var by={},hr=[],mx=1;TRIG.forEach(function(t){by[t[0]]=0});for(var i=0;i<24;i++)hr[i]=0;
  S.journal.forEach(function(j){if(j.t&&by[j.t]!==undefined)by[j.t]++;hr[new Date(j.ts).getHours()]++});
  var tmx=Math.max(1,Math.max.apply(null,TRIG.map(function(t){return by[t[0]]}))),hmx=Math.max(1,Math.max.apply(null,hr)),rk=riskHours();
  h+='<div class="card"><h2>🔎 Tes déclencheurs</h2>';
  if(!S.journal.length)h+='<p class="mute">Le journal se remplit quand tu utilises « J\'ai une envie ». Après quelques envies, tu verras ici ce qui les provoque.</p>';
  else{h+=TRIG.map(function(t){return '<div class="hb"><span>'+t[1]+' '+t[2]+'</span><i style="width:'+(by[t[0]]/tmx*100*0.55).toFixed(0)+'%"></i><span style="flex:0 0 auto">'+by[t[0]]+'</span></div>'}).join("");
    h+='<h3 style="margin-top:12px">Heures des envies</h3><svg class="ch" viewBox="0 0 240 70">';
    hr.forEach(function(n,k){var bh=n/hmx*50;h+='<rect x="'+(k*10+1)+'" y="'+(55-bh)+'" width="8" height="'+Math.max(1,bh)+'" rx="2" style="fill:'+(rk.indexOf(k)>=0?'var(--acc)':'var(--pri)')+';opacity:'+(n?1:.25)+'"/>'});
    h+='<text x="0" y="68" font-size="7" style="fill:var(--mute)">0h</text><text x="116" y="68" font-size="7" style="fill:var(--mute)">12h</text><text x="226" y="68" font-size="7" style="fill:var(--mute)">23h</text></svg>';
    h+=rk.length?'<p>⚠️ Moments à risque : '+rk.map(function(x){return x+"h"}).join(", ")+'</p>':'<p class="mute">Pas encore de moment à risque net (il faut au moins 2 envies sur la même heure).</p>';
    h+='<div class="sw"><span>Me prévenir avant ces moments</span><input type="checkbox" id="r_risk"'+(S.rem.risk?" checked":"")+'></div>'}
  h+='</div>';
  h+='<div class="card"><h2>🧭 Mon plan par déclencheur</h2><p class="mute">Une phrase prête pour chaque situation. Elle s\'affiche après une envie.</p>'+TRIG.map(function(t){return '<label class="field"><span>'+t[1]+' '+t[2]+'</span><input data-c="plan" data-v="'+t[0]+'" maxlength="120" value="'+esc(S.plans[t[0]]||DEFPLAN[t[0]])+'"></label>'}).join("")+'</div>';
  var n=S.nrt;
  h+='<div class="card"><h2>💊 Substituts nicotiniques</h2><div class="sw"><span>Suivre mes doses</span><input type="checkbox" id="nrt_on"'+(n.on?" checked":"")+'></div>';
  if(n.on){var al=nrtAllow(),td=nrtToday();
    h+=al>0?'<div class="timer" style="font-size:26px;text-align:center">'+td+' / '+al+' doses</div><div class="bar dk"><i style="width:'+Math.min(100,td/al*100)+'%"></i></div><div class="row sp"><button class="btn sec" data-a="nrtminus">−</button><button class="btn" data-a="nrtplus">+ une dose</button></div><p class="mute sp">'+(td>al?"Au-dessus de ton palier du jour : essaie plutôt une respiration ou un défi.":"Palier du jour. Il baisse d'une dose tous les "+n.stepDays+" jours.")+'</p>':'<p style="margin:10px 0">🎉 Palier à 0 : tu as terminé ta réduction.</p>';
    h+='<div class="row"><label class="field"><span>Produit</span><input id="nrt_p" maxlength="30" value="'+esc(n.product)+'" placeholder="Patch, gomme…"></label><label class="field"><span>Doses/jour au départ</span><input id="nrt_s" type="number" inputmode="numeric" min="1" max="30" value="'+n.start+'"></label></div>'+
    '<label class="field"><span>Baisser d\'une dose tous les (jours)</span><input id="nrt_d" type="number" inputmode="numeric" min="1" max="60" value="'+n.stepDays+'"></label><button class="btn sec" data-a="nrtsave">Enregistrer le plan</button>';}
  h+='<p class="mute sp">Suis les indications de ton médecin ou de ton pharmacien : ce suivi ne remplace pas leur avis.</p></div>';
  var lj=S.journal.slice(-8).reverse();
  if(lj.length)h+='<div class="card"><h2>📖 Dernières envies</h2>'+lj.map(function(j){var d=new Date(j.ts);return '<div class="sw"><span>'+(j.held?"🛡️":"💔")+' '+esc(trigLabel(j.t))+(j.i?" · "+j.i+"/5":"")+'</span><span class="mute">'+pad(d.getDate())+"/"+pad(d.getMonth()+1)+" "+pad(d.getHours())+"h"+pad(d.getMinutes())+'</span></div>'}).join("")+'</div>';
  return h;
}
function goalVal(g,c){return g.type==="streak"?c.streakH/24:g.type==="money"?c.money:g.type==="cigs"?c.avoided:g.type==="cravings"?S.cravings:(g.done?1:0)}
function gTitle(g){return g.type==="custom"?g.label:g.type==="streak"?"Tenir "+g.target+" jour"+(g.target>1?"s":"")+" sans fumer":g.type==="money"?"Économiser "+g.target+" €":g.type==="cigs"?"Éviter "+g.target+" cigarettes":"Surmonter "+g.target+" envies"}
function playHTML(){
  var c=calc(),key=dkey(Date.now()),done=S.ch[key]||[],picks=dailyPicks(Date.now()),wk=weeklyCur(),wv=wk[2](),wid=weekId(),claimed=!!S.wk[wid];
  var h='<div class="card"><h1>🎯 Défis et objectifs</h1></div><div class="card"><h2>Défis du jour (+10 XP)</h2>'+picks.map(function(p){var on=done.indexOf(p[0])>=0;return '<div class="ck'+(on?" on":"")+'" data-a="ch" data-v="'+p[0]+'"><div class="b">'+(on?"✓":p[1])+'</div><span>'+esc(p[2])+'</span></div>'}).join("")+'</div>';
  h+='<div class="card"><h2>📅 Défi de la semaine (+40 XP)</h2><p>'+esc(wk[0])+'</p><div class="bar dk"><i style="width:'+Math.min(100,wv/wk[1]*100)+'%"></i></div><p class="mute">'+Math.min(wv,wk[1])+' / '+wk[1]+'</p>'+(claimed?'<p style="margin-top:8px">✅ Récompense récupérée</p>':(wv>=wk[1]?'<button class="btn sp" data-a="claimwk">Récupérer mes 40 XP</button>':""))+'</div>';
  h+='<div class="card"><h2>Mes objectifs</h2>';
  if(!S.goals.length)h+='<p class="mute">Aucun objectif pour l\'instant. Crée le premier ci-dessous.</p>';
  S.goals.forEach(function(g,i){var v=goalVal(g,c),t=g.type==="custom"?1:g.target,p=Math.min(100,v/t*100);
    h+='<div style="padding:10px 0;border-top:1px solid var(--line)"><div class="goal'+(g.done?" done":"")+'"><div style="flex:1"><h3>'+(g.done?"✅ ":"")+esc(gTitle(g))+'</h3>'+(g.reward?'<span class="rew">🎁 '+esc(g.reward)+'</span>':"")+'</div><button class="x" data-a="goaldel" data-v="'+i+'" aria-label="Supprimer">✕</button></div>'+
    (g.type==="custom"?(g.done?"":'<button class="btn sm sec sp" data-a="goalchk" data-v="'+i+'">Marquer comme fait</button>'):'<div class="bar dk"><i style="width:'+p.toFixed(1)+'%"></i></div><div class="mute">'+(g.type==="money"?eur(Math.min(v,t)):num(Math.min(v,t)))+" / "+(g.type==="money"?eur(t):num(t))+'</div>')+'</div>'});
  h+='<details style="margin-top:8px"><summary>➕ Nouvel objectif</summary><label class="field"><span>Type</span><select id="g_t" data-c="gtype">'+Object.keys(GT).map(function(k){return '<option value="'+k+'">'+GT[k]+'</option>'}).join("")+'</select></label>'+
  '<label class="field" id="g_nw"><span>Valeur à atteindre</span><input id="g_n" type="number" inputmode="decimal" min="1" value="7"></label>'+
  '<label class="field" id="g_lw" style="display:none"><span>Ton objectif</span><input id="g_l" maxlength="60" placeholder="Ex. : courir 2 km sans m\'arrêter"></label>'+
  '<label class="field"><span>Récompense (facultatif)</span><input id="g_r" maxlength="60" placeholder="Ex. : un resto"></label><p class="err" id="g_e"></p><button class="btn" data-a="goaladd">Ajouter l\'objectif</button></details></div>';
  var av=availMoney(c);
  h+='<div class="card"><h2>🎁 Ma cagnotte</h2><p><b>'+eur(av)+'</b> disponibles pour te faire plaisir</p><p class="mute">Écrit ce que tu t\'offriras avec l\'argent des cigarettes non fumées.</p>';
  S.wish.forEach(function(w,i){var ok=av>=w.cost;h+='<div style="padding:10px 0;border-top:1px solid var(--line)"><div class="goal'+(w.got?" done":"")+'"><div style="flex:1"><h3>'+(w.got?"✅ ":"🎁 ")+esc(w.label)+' · '+eur(w.cost)+'</h3></div><button class="x" data-a="wishdel" data-v="'+i+'" aria-label="Supprimer">✕</button></div>'+
    (w.got?"":'<div class="bar dk"><i style="width:'+Math.min(100,av/w.cost*100).toFixed(1)+'%"></i></div>'+(ok?'<button class="btn sm sp" data-a="wishget" data-v="'+i+'">Je me l\'offre !</button>':'<div class="mute">Encore '+eur(w.cost-av)+'</div>'))+'</div>'});
  h+='<details style="margin-top:8px"><summary>➕ Ajouter une envie</summary><div class="chips">'+WISHES.map(function(x,i){return '<button class="chip" data-a="wishsug" data-v="'+i+'">'+esc(x[0])+' · '+x[1]+' €</button>'}).join("")+'</div><div class="row"><label class="field"><span>Quoi ?</span><input id="w_l" maxlength="40"></label><label class="field"><span>Prix (€)</span><input id="w_c" type="number" inputmode="decimal" min="1"></label></div><p class="err" id="w_e"></p><button class="btn" data-a="wishadd">Ajouter</button></details></div>';
  return h;
}
function treeSVG(c,li){
  var seed=12345;function rnd(){seed=(seed+0x6D2B79F5)|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
  var gy=225,days=Math.floor(c.totalH/24),th=14+li*16+Math.min(30,days),tw=6+li*1.6,topY=gy-th,svg='<svg class="tree" viewBox="0 0 300 250" role="img" aria-label="Ton arbre">';
  svg+='<text x="250" y="40" font-size="30" text-anchor="middle">☀️</text>';
  if(li>=8)svg+='<text x="70" y="60" font-size="34">🌈</text>';
  svg+='<ellipse cx="150" cy="'+(gy+6)+'" rx="120" ry="14" style="fill:var(--pri);opacity:.35"/>';
  if(li<1&&days<1){svg+='<text x="150" y="'+(gy+2)+'" font-size="34" text-anchor="middle">🌱</text>'}
  else{
    svg+='<path d="M'+(150-tw)+','+gy+' L'+(150-tw/2)+','+topY+' L'+(150+tw/2)+','+topY+' L'+(150+tw)+','+gy+'Z" style="fill:#8a5a3b"/>';
    var n=Math.min(70,5+days*2+li*5),R=18+li*8;
    for(var i=0;i<n;i++){var a=rnd()*6.283,d=Math.sqrt(rnd())*R,x=150+Math.cos(a)*d*1.3,y=topY-8+Math.sin(a)*d*.8,r=10+rnd()*(8+li),col=["#2f9e6f","#3cb68a","#58c79d","#278a5f"][Math.floor(rnd()*4)];svg+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+r.toFixed(1)+'" style="fill:'+col+'"/>'}
    var f=Math.min(12,Object.keys(S.badges).length);for(var k=0;k<f;k++){var a2=rnd()*6.283,d2=Math.sqrt(rnd())*R*.9;svg+='<circle cx="'+(150+Math.cos(a2)*d2*1.2).toFixed(1)+'" cy="'+(topY-8+Math.sin(a2)*d2*.75).toFixed(1)+'" r="4" style="fill:#e8505b"/>'}
  }
  if(li>=2)svg+='<text x="'+(150-R0(li)-10)+'" y="'+(topY-6)+'" font-size="20">🐦</text>';
  if(li>=4)svg+='<text x="215" y="'+(topY+20)+'" font-size="20">🦋</text>';
  if(li>=6)svg+='<text x="190" y="'+(gy+2)+'" font-size="22">🐿️</text>';
  if(li>=3)svg+='<text x="70" y="'+(gy+4)+'" font-size="18">🌼</text><text x="235" y="'+(gy+6)+'" font-size="18">🌷</text>';
  return svg+'</svg>';
}
function R0(li){return 18+li*8}
function worldHTML(){
  var c=calc(),xp=xpOf(c),li=lvlOf(xp),m=c.streakH*60;
  var h='<div class="card"><h1>🌳 Mon monde</h1><p class="mute" style="margin-top:6px">Ton arbre grandit avec ton niveau et chaque jour sans fumer. Les fruits sont tes badges.</p></div><div class="card" style="padding:10px">'+treeSVG(c,li)+'<p style="text-align:center;margin-top:8px"><b>Niveau '+(li+1)+' · '+LEVELS[li][1]+'</b></p></div>';
  h+='<div class="card"><h2>🏅 Badges ('+Object.keys(S.badges).length+'/'+BADGES.length+')</h2><div class="badges">'+BADGES.map(function(b){return '<div class="badge'+(S.badges[b[0]]?"":" off")+'"><span class="e">'+b[2]+'</span>'+b[1]+'</div>'}).join("")+'</div></div>';
  h+='<div class="card"><h2>🎮 Minijeu anti-envie</h2><p class="mute">Éclate un maximum de bulles en 20 secondes. Parfait pour occuper les mains et l\'esprit.</p><p class="sp">Meilleur score : <b>'+S.best+'</b></p><button class="btn sp" data-a="game">Jouer</button></div>';
  h+='<div class="card"><h2>❤️ Ton corps récupère</h2><p class="mute">Repères indicatifs, depuis ta dernière cigarette.</p>'+MILES.map(function(x){var d=m>=x[0];return '<div class="ms'+(d?" done":"")+'"><div class="dot">'+(d?"✓":x[3])+'</div><div><h3>'+x[1]+'</h3><div class="mute">'+esc(x[2])+'</div></div></div>'}).join("")+'</div>';
  return h;
}
function tgCode(){var o={n:S.name,pd:S.perDay,pp:S.packPrice,ps:S.packSize,q:S.quitTs,b:S.bankH,s:S.slips,w:S.why};try{return btoa(unescape(encodeURIComponent(JSON.stringify(o))))}catch(e){return ""}}
function supportMsg(){var c=calc(),d=Math.floor(c.streakH/24);return "Salut"+(S.support.name?" "+S.support.name:"")+" ! Petite nouvelle : "+(d>=1?d+" jour"+(d>1?"s":""):Math.floor(c.streakH)+" heure"+(Math.floor(c.streakH)>1?"s":""))+" sans fumer 🎉 Déjà "+num(c.avoided)+" cigarettes évitées et "+eur(c.money)+" de côté. Un petit mot d'encouragement me ferait plaisir 💪"}
function moreHTML(){
  var r=S.rem,perm="Notification" in window?Notification.permission:"indisponible";
  var h='<div class="card"><h1>⚙️ Plus</h1></div>';
  h+='<div class="card"><h2>📣 Partager</h2><div class="row"><button class="btn" data-a="card">Carte à partager</button></div><label class="field"><span>Prénom de mon proche (soutien)</span><input id="sp_n" maxlength="30" value="'+esc(S.support.name)+'"></label><div class="row"><button class="btn sec" data-a="copymsg">Copier le message</button><a class="btn sec" id="wa" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(supportMsg())+'">WhatsApp</a></div></div>';
  h+='<div class="card"><h2>🔔 Notifications</h2><p class="mute">Repères santé, badges, objectifs, défis et deux rappels par jour, quand l\'appli est ouverte. Pour être prévenu appli fermée, utilise le bot Telegram ci-dessous.</p>'+
  '<div class="sw"><span>Rappels quotidiens</span><input type="checkbox" id="r_on"'+(r.on?" checked":"")+'></div><div class="row"><label class="field"><span>Matin</span><input type="time" id="r_m" value="'+r.morning+'"></label><label class="field"><span>Soir</span><input type="time" id="r_e" value="'+r.evening+'"></label></div>'+
  '<p class="mute" id="r_st">Autorisation système : '+esc(perm)+'</p><div class="row sp"><button class="btn sec" data-a="askperm">Autoriser</button><button class="btn sec" data-a="test">Tester</button></div></div>';
  h+='<div class="card"><h2>✈️ Bot Telegram (vrais rappels)</h2><p class="mute">Le bot t\'écrit même appli fermée. Dans Telegram, envoie-lui <b>/importer</b> suivi de ce code pour reprendre tes données.</p><div class="row sp"><button class="btn sec" data-a="copycode">Copier mon code</button><a class="btn sec" href="https://t.me/Souffle_stop_bot" target="_blank" rel="noopener" style="text-align:center;text-decoration:none">Ouvrir le bot</a></div></div>';
  h+='<div class="card"><h2>🆘 Besoin d\'aide ?</h2><p>Tabac Info Service : <b>39 89</b> (service public d\'aide à l\'arrêt).</p><p class="sp"><a href="https://www.tabac-info-service.fr" target="_blank" rel="noopener" style="color:var(--pri)">tabac-info-service.fr</a></p><p class="mute sp">Ton médecin, ton pharmacien ou une consultation de tabacologie peuvent aussi t\'accompagner, et te prescrire des substituts.</p></div>';
  h+='<div class="card"><h2>🧾 Mes données</h2><label class="field"><span>Cigarettes par jour (avant)</span><input id="p_pd" type="number" inputmode="numeric" min="1" value="'+S.perDay+'"></label><div class="row"><label class="field"><span>Prix du paquet (€)</span><input id="p_pp" type="number" inputmode="decimal" step="0.1" min="1" value="'+S.packPrice+'"></label><label class="field"><span>Cigarettes / paquet</span><input id="p_ps" type="number" inputmode="numeric" min="1" value="'+S.packSize+'"></label></div><label class="field"><span>Ma raison</span><input id="p_why" maxlength="120" value="'+esc(S.why)+'"></label><button class="btn" data-a="savedata">Enregistrer</button></div>';
  h+='<div class="card"><h2>💾 Sauvegarde</h2><p class="mute">Synchronisation avec ton compte : <b>'+esc(syncMsg)+'</b>. Une sauvegarde manuelle protège aussi tes données.</p><div class="row sp"><button class="btn sec" data-a="export">Exporter</button><button class="btn sec" data-a="importopen">Restaurer</button></div></div>';
  h+='<div class="card"><button class="btn bad" data-a="reset">Tout effacer et recommencer</button></div>';
  return h;
}
var scrollY0=0;
function render(){
  if(!S){renderOnboard();return}
  $("nav").style.display="flex";
  var T=[["home","🏠","Accueil"],["track","📊","Suivi"],["play","🎯","Défis"],["world","🌳","Monde"],["more","⚙️","Plus"]];
  $("nav").innerHTML=T.map(function(t){return '<button data-a="tab" data-v="'+t[0]+'" class="'+(tab===t[0]?"on":"")+'"><span>'+t[1]+'</span>'+t[2]+'</button>'}).join("");
  var y=window.scrollY||0;
  $("app").innerHTML=tab==="home"?homeHTML():tab==="track"?trackHTML():tab==="play"?playHTML():tab==="world"?worldHTML():moreHTML();
  window.scrollTo(0,y);
}
