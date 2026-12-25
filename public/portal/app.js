(function(){
"use strict";
var $=function(s){return document.querySelector(s)};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
var DOW=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],DAYS=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
var HOUR=36e5,PHONE="(469) 307-6899",SMS="sms:+14693076899",ME=null,SPAN=28,SKEW=0;
/* The portal runs on Dallas time whatever the phone is set to: NOW() is the server clock. */
function NOW(){return Date.now()+SKEW}
function dayStart(offset){var d=new Date(NOW());d.setHours(0,0,0,0);d.setDate(d.getDate()+offset);return d}
function at(offset,h){var d=dayStart(offset);d.setHours(Math.floor(h),Math.round((h%1)*60));return d.getTime()}
function hourOf(ts){var d=new Date(ts);return d.getHours()+d.getMinutes()/60}
function dayKey(ts){var d=new Date(ts);return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()}
function fmtDay(ts){var d=new Date(ts);return DOW[d.getDay()]+", "+MON[d.getMonth()]+" "+d.getDate()}
function fmtH(h){var hh=Math.floor(h),m=Math.round((h-hh)*60);return ((hh+11)%12+1)+":"+(m<10?"0":"")+m+" "+(hh<12?"AM":"PM")}
function fmtTime(ts){return fmtH(hourOf(ts))}
function nextDow(dow,min){for(var i=min;i<min+8;i++){if(dayStart(i).getDay()===dow)return i}return min}
function money(n){return "$"+n.toLocaleString()}
function plural(n){return n+" "+(n===1?"lesson":"lessons")}
function range(a,b){var o=[];for(var i=a;i<=b;i++)o.push(i);return o}
function ico(p){return '<svg class="i" viewBox="0 0 24 24">'+p+'</svg>'}
var I={arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',pin:'<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',play:'<path d="M8 5l12 7-12 7z"/>',check:'<path d="M5 12l5 5 9-10"/>',out:'<path d="M14 5h5v5M19 5l-8 8M11 7H6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-5"/>',home:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',leaf:'<path d="M12 7c-2-3-8-2-8 4 0 5 4 10 8 10s8-5 8-10c0-6-6-7-8-4z"/><path d="M12 7c0-2 1-4 3-4"/>',vid:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',msg:'<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',people:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 7M18 14c2 .700 3.200 2.700 3.500 6"/>',repeat:'<path d="M4 12a8 8 0 0 1 13.700-5.700L20 8M20 4v4h-4M20 12a8 8 0 0 1-13.700 5.700L4 16M4 20v-4h4"/>'};

/* ============================================================
   LIVE DATA. Everything comes from the Simmons Performance
   Portal database and every change goes through it. The
   database enforces the rules (one lesson at a time, lesson
   hours, the evening lock, the 12-hour window, weekly holds),
   so what this page shows is a preview and the server decides.
   Times are Dallas wall-clock times.
   ============================================================ */
var SB_URL="https://sydyjflmqvxsmkxejpgh.supabase.co",SB_KEY="sb_publishable_5rVlNZVjrkeHR0nIurWnwQ_NmNfOPhs";
var sb=window.supabase.createClient(SB_URL,SB_KEY);
var CFG={hours:{},eveningLock:{on:true,from:17,gyms:["fortis","iron"]},holds:[]};
var CARD_MSG="",PACKS=[],CLIENTS=[],BOOK=[],CAL=[],CLOSED={},UNLOCK={},MY=null,PAY={zelle:"",cash:"",card:false},BOOTED=false,BUSY=false;
var S={pending:[],declined:[],history:[],cards:[],inbox:[],packSize:8,lastPack:"p8"};
Object.defineProperty(S,"balance",{get:function(){var c=client(ME);return c?c.balance:0}});
var U={role:null,loc:"fortis",day:1,resched:null,aday:0,aview:"day",pick:null,mode:"in",msg:""};
function P(s){var m=String(s).match(/(\d+)-(\d+)-(\d+)(?:[T ](\d+):(\d+))?/);return new Date(+m[1],m[2]-1,+m[3],+(m[4]||0),+(m[5]||0)).getTime()}
function p2(n){return (n<10?"0":"")+n}
function Zd(ts){var d=new Date(ts);return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate())}
function Z(ts){var d=new Date(ts);return Zd(ts)+" "+p2(d.getHours())+":"+p2(d.getMinutes())+":00"}
function fmtPhone(d){return "("+d.slice(0,3)+") "+d.slice(3,6)+"-"+d.slice(6)}
function digitsOf(v){return String(v).replace(/\D/g,"").replace(/^1(?=\d{10}$)/,"")}
function first(c){return esc(c.name.split(" ")[0])}
function client(id){return CLIENTS.filter(function(c){return c.id===id})[0]}
function pack(id){return PACKS.filter(function(p){return p.id===id})[0]}
function seenKey(){return "spc-notes-"+ME}
function seen(){try{return +localStorage.getItem(seenKey())||0}catch(e){return 0}}
function markRead(){var top=S.inbox.reduce(function(a,m){return Math.max(a,m.id)},0);try{localStorage.setItem(seenKey(),top)}catch(e){}S.inbox.forEach(function(m){m.unread=false})}
function unread(){return S.inbox.filter(function(m){return m.unread}).length}
/* The one unbooked week a weekly hold still protects (worked out by the server). 0 once it has lapsed. */
function graceTs(hd){return hd.g&&hd.g>NOW()?hd.g:0}
/* Everything on the calendar for one day: booked lessons plus each weekly hold's protected week. */
function occ(ts){var k=dayKey(ts);return CAL.filter(function(e){return e.k===k})}
function apply(st){
 SKEW=P(st.now)-Date.now();ME=st.me;
 var all=st.clients.map(function(c){return {id:c.id,name:c.name,digits:c.phone,phone:fmtPhone(c.phone),balance:c.balance,role:c.role,login:c.login,code:c.code||"",locked:!!c.locked,prices:c.prices&&Object.keys(c.prices).length?c.prices:null}});
 MY=all.filter(function(c){return c.id===ME})[0];U.role=MY.role;
 CLIENTS=all.filter(function(c){return c.role==="client"});
 CFG.hours=st.hours||{};CFG.eveningLock={on:!!st.lock_on,from:+st.lock_from,gyms:["fortis","iron"]};
 CFG.holds=st.holds.map(function(h){return {id:h.id,client:h.client,loc:h.loc,dow:h.dow,h:+h.h,g:h.grace?P(h.grace):0}});
 CAL=st.calendar.map(function(e){var ts=P(e.starts);return {ts:ts,k:dayKey(ts),h:hourOf(ts),loc:e.loc,client:e.client||null,kind:e.kind,id:e.id}});
 BOOK=CAL.filter(function(e){return e.kind==="booking"&&e.client}).map(function(e){return {id:e.id,ts:e.ts,loc:e.loc,client:e.client}});
 CLOSED={};st.closed.forEach(function(c){CLOSED[c.loc+"|"+P(c.starts)]=1});
 UNLOCK={};st.evenings.forEach(function(e){UNLOCK[e.loc+"|"+dayKey(P(e.day))]=1});
 PACKS=st.packs||[];PAY={zelle:st.pay_zelle||"",cash:st.pay_cashapp||"",card:!!st.pay_card};
 var pays=st.payments||[],done=pays.filter(function(p){return p.status==="confirmed"&&p.client===ME});
 S.pending=pays.filter(function(p){return p.status==="pending"});
 S.cards=pays.filter(function(p){return p.status==="confirmed"&&p.via==="Card"}).slice(0,5);
 S.declined=pays.filter(function(p){return p.status==="declined"&&p.client===ME&&Date.now()-Date.parse(p.decided)<7*24*HOUR});
 S.history=done.map(function(p){return {d:Date.parse(p.decided),label:p.name,amt:p.price}});
 S.lastPack=(done.filter(function(p){return p.n>1&&pack(p.pack)})[0]||{}).pack||(pack("p8")?"p8":(PACKS[0]||{}).id);
 S.packSize=done[0]?done[0].n:8;
 var sn=seen();S.inbox=(st.notes||[]).map(function(n){return {id:n.id,client:n.client,title:n.title,body:n.body,d:Date.parse(n.at),unread:n.id>sn}});
 HAB=(st.habits||[]).map(function(x){return {client:x.client,day:x.day,water:!!x.water,steps:!!x.steps,sleep:!!x.sleep}});
 WTS=(st.weights||[]).map(function(x){return {client:x.client,day:x.day,lbs:+x.lbs,t:P(x.day)}});
 ACT=st.activity||[];
 LESSONS=(st.lessons||[]).map(function(x){return {id:x.id,client:x.client,loc:x.loc,ts:P(x.starts),covered:x.covered||"",homework:x.homework||""}});
 BOOTED=true;
 if(U.role==="client"&&!openCount(U.loc,U.day))U.day=firstOpen(U.loc)||1}
function busy(on){BUSY=on;document.body.classList.toggle("busy",on)}
function fail(e){var m=(e&&e.message)||"";toast(/^[A-Z0-9][^{}<>]{3,140}[.!]$/.test(m)&&!/JWT|fetch|schema|function|permission|violates|constraint|relation|column/i.test(m)?m:(/no_double_booking/.test(m)?"That time was just taken. Pick another.":"That did not go through. Try again."))}
/* One change = one database call. The reply is the fresh state, so the screen always shows what is really booked. */
function call(fn,args,ok){if(BUSY)return;busy(true);
 sb.rpc(fn,args||{}).then(function(r){busy(false);
  if(r.error){fail(r.error);load(true);return}
  apply(r.data);render(true);if(ok)ok()},function(){busy(false);toast("No connection. Try again.")})}
function load(quiet){return sb.rpc("portal_state").then(function(r){
  if(r.error){if(!quiet||/Not allowed|JWT/i.test(r.error.message||"")){sb.auth.signOut();U.role=null;U.msg="This login is not set up yet. Text Connor at "+PHONE+".";BOOTED=true;render()}return false}
  apply(r.data);if(quiet){if(!$("#scrim").classList.contains("open"))render(true)}else render();return true},function(){if(!quiet){BOOTED=true;U.role=null;U.msg="No connection. Check your signal and reload.";render()}return false})}
function uuid(){return window.crypto&&crypto.randomUUID?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g,function(){return (Math.random()*16|0).toString(16)})}
/* Payment screenshots are shrunk to a JPEG in the browser before upload. */
function shrink(file){return new Promise(function(res,rej){var img=new Image(),u=URL.createObjectURL(file);
 img.onload=function(){var s=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s));
  c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(function(b){if(b)res(b);else rej()},"image/jpeg",.85)};
 img.onerror=function(){URL.revokeObjectURL(u);rej()};img.src=u})}

var LOCS={
 fortis:{name:"Fortis MMA",sub:"Downtown Dallas · mornings and evenings",tag:"In person"},
 iron:{name:"Iron MMA",sub:"Richardson · late morning to evening",tag:"In person"},
 online:{name:"Online lesson",sub:"Live video call · any open lesson time",tag:"Online"}
};
function priceOf(p,c){c=c||client(ME);var v=c.prices&&+c.prices[p.id];return v>0?v:p.price}
function perLesson(x){return "$"+(x%1?x.toFixed(2):x)}
function rawHours(loc,dow){return ((CFG.hours[loc]||{})[dow]||[]).slice().sort(function(a,b){return a-b})}
/* Online lessons can go in any Fortis or Iron lesson time, plus any online-only times. A lesson booked anywhere blocks that time everywhere (see status). */
function hoursFor(loc,dow){if(loc!=="online")return rawHours(loc,dow);
 var out=rawHours("online",dow);["fortis","iron"].forEach(function(k){rawHours(k,dow).forEach(function(x){if(out.indexOf(x)<0)out.push(x)})});
 return out.sort(function(a,b){return a-b})}
/* One slot's state for one viewer: mine, taken, closed, busy (Connor is in another lesson), locked (evening lock), soon (inside 12 hours), open. */
function status(ts,loc,viewer){
 var h=hourOf(ts),o=occ(ts),i,e,L=CFG.eveningLock;
 for(i=0;i<o.length;i++){e=o[i];if(e.loc===loc&&e.h===h)return {st:e.client===viewer?"mine":"taken",e:e}}
 if(CLOSED[loc+"|"+ts])return {st:"closed"};
 for(i=0;i<o.length;i++){e=o[i];if(Math.abs(e.h-h)<1)return {st:"busy",e:e}}
 if(L.on&&h>=L.from&&L.gyms.indexOf(loc)>-1&&!UNLOCK[loc+"|"+dayKey(ts)]){
  for(i=0;i<o.length;i++){e=o[i];if(e.loc!==loc&&L.gyms.indexOf(e.loc)>-1&&e.h>=L.from)return {st:"locked",e:e}}}
 if(ts-NOW()<12*HOUR||dayKey(ts)===dayKey(NOW()))return {st:"soon"}; /* no same-day booking: clients message Connor */
 return {st:"open"}}
function openCount(loc,i){return hoursFor(loc,dayStart(i).getDay()).filter(function(hr){return status(at(i,hr),loc,ME).st==="open"}).length}
function firstOpen(loc,from){for(var i=from||1;i<=SPAN;i++){if(openCount(loc,i))return i}return 0}
function holdFor(b){var dow=new Date(b.ts).getDay(),h=hourOf(b.ts);return CFG.holds.filter(function(x){return x.client===b.client&&x.loc===b.loc&&x.dow===dow&&x.h===h})[0]}
function heldLine(hd){var g=graceTs(hd);return !g?"Released. No lessons left.":(client(hd.client).balance>0?"Books itself each week":"Held through "+fmtDay(g)+", then released")}
function holdText(hd){return DAYS[hd.dow]+"s · "+fmtH(hd.h)+" · "+LOCS[hd.loc].name}
/* The time this client usually trains, taken from their next lesson, and the next open week for it. */
function usual(){var b=upcoming()[0];if(!b||CFG.holds.some(function(x){return x.client===ME}))return null;var dow=new Date(b.ts).getDay(),h=hourOf(b.ts);
 for(var i=1;i<=SPAN;i++){if(dayStart(i).getDay()===dow&&status(at(i,h),b.loc,ME).st==="open")return {ts:at(i,h),loc:b.loc,i:i}}return null}
function toast(t){var el=$("#toast");el.textContent=t;el.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(function(){el.classList.remove("show")},3000)}
function openSheet(h){$("#sheet").innerHTML='<button class="x" type="button" data-act="close" aria-label="Close">×</button>'+h;$("#scrim").classList.add("open");$("#sheet").scrollTop=0}
function closeSheet(){$("#scrim").classList.remove("open")}
function upcoming(){var n=NOW();return BOOK.filter(function(b){return b.client===ME&&b.ts>n})}
function head(eb,h,p){return '<div class="head"><div class="eyebrow">'+eb+'</div><h1>'+h+'</h1>'+(p?'<p>'+p+'</p>':'')+'</div>'}
function ring(){var max=Math.max(S.packSize,S.balance,1),c=2*Math.PI*48,off=c*(1-S.balance/max);
 return '<div class="ring"><svg viewBox="0 0 116 116" width="116" height="116"><circle cx="58" cy="58" r="48" fill="none" stroke="#33302A" stroke-width="10"/><circle cx="58" cy="58" r="48" fill="none" stroke="#C99A4B" stroke-width="10" stroke-linecap="round" stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'" transform="rotate(-90 58 58)"/></svg><b>'+S.balance+'</b></div>'}
function balanceCard(cta){return '<div class="card balance">'+ring()+'<div class="stack" style="gap:8px"><h3>'+(S.balance===1?"Lesson":"Lessons")+' left</h3><p class="muted small">'+upcoming().length+' booked and coming up</p>'+(cta?'<div><a class="btn gold-btn sm" href="#book">Book a lesson</a></div>':'')+'</div></div>'}
/* One-tap renew: shows at 2 lessons or fewer. Leads with the client's last pack, offers the next size up. */
function renewCard(){
 if(S.balance>2)return "";
 var p=pack(S.lastPack)||PACKS[0],bigger=PACKS[PACKS.indexOf(p)+1];if(!p||U.role!=="client")return "";
 var h='<div class="card renew"><div class="stack" style="gap:6px"><div class="eyebrow">'+(S.balance===0?"Out of lessons":"Running low")+'</div><div class="big">'+(S.balance===0?"No lessons left":plural(S.balance)+" left")+'</div><p class="small">Renew now so your weekly time stays yours.</p></div><div class="acts"><button class="btn" data-act="buy" data-id="'+p.id+'">Renew '+p.name+' · '+money(priceOf(p))+'</button>';
 if(bigger)h+='<button class="link" data-act="buy" data-id="'+bigger.id+'">Or get '+bigger.n+' lessons at '+perLesson(priceOf(bigger)/bigger.n)+' each</button>';
 return h+'</div></div>'}
function bookingItem(b){var d=new Date(b.ts),L=LOCS[b.loc],wk=holdFor(b);
 return '<div class="item"><div class="cal"><small>'+MON[d.getMonth()]+'</small><b>'+d.getDate()+'</b></div><div class="grow"><div class="row" style="gap:8px"><b>'+DOW[d.getDay()]+' · '+fmtTime(b.ts)+'</b>'+(wk?'<span class="pill">Weekly</span>':'')+'</div><p class="muted small">'+L.name+' · '+L.tag+' · 60 min</p><div class="row" style="margin-top:8px;gap:8px 16px">'+(b.loc==="online"?'<button class="link" data-act="join">Join video call</button>':'')+(wk?'':'<button class="link gold" data-act="make-weekly" data-id="'+b.id+'">Make it weekly</button>')+'<button class="link" data-act="resched" data-id="'+b.id+'">Reschedule</button><button class="link danger" data-act="cancel" data-id="'+b.id+'">Cancel</button></div></div></div>'}

/* ---------- Login and sign-up ---------- */
function vLogin(){
 var up=U.mode==="up",note=U.msg?'<div class="note warn">'+ico(I.info)+'<span>'+esc(U.msg)+'</span></div>':'';
 var top='<div class="login"><img src="/portal/logo.webp" width="112" height="112" alt="Simmons Performance Coaching logo"><div class="stack" style="gap:6px;text-align:center"><h1>'+(up?'Create your <span class="gold">login.</span>':'Client <span class="gold">login.</span>')+'</h1><p class="muted">Book lessons, add packs and see what Connor sent you.</p></div>'+note;
 if(up)return top+'<form class="card stack" id="signupform" novalidate><label class="field" for="s-name">Your name<input id="s-name" maxlength="60" autocomplete="name" placeholder="First and last name"></label><label class="field" for="s-phone">Phone number<input id="s-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(214) 555-0100"></label><label class="field" for="s-pass">Choose a password<span class="passrow"><input id="s-pass" type="password" autocomplete="new-password" placeholder="At least 8 characters"><button type="button" class="link" data-act="showpass" data-id="s-pass">Show</button></span></label><label class="field" for="s-code">Sign-up code from Connor<input id="s-code" maxlength="12" autocomplete="off" autocapitalize="characters" placeholder="Only if he sent you one"></label><p class="err" id="l-err" role="alert" hidden></p><button class="btn block" type="submit">Create login</button></form><p class="small muted" style="text-align:center">Already have a login? <button class="link" data-act="mode" data-id="in">Log in</button></p></div>';
 return top+'<form class="card stack" id="loginform" novalidate><label class="field" for="l-phone">Phone number<input id="l-phone" type="tel" inputmode="tel" autocomplete="username" placeholder="(214) 555-0100"></label><label class="field" for="l-pass">Password<span class="passrow"><input id="l-pass" type="password" autocomplete="current-password"><button type="button" class="link" data-act="showpass" data-id="l-pass">Show</button></span></label><p class="err" id="l-err" role="alert" hidden></p><button class="btn block" type="submit">Log in</button><p class="small muted" style="text-align:center">Forgot your password? Text Connor at <a href="'+SMS+'">'+PHONE+'</a></p></form>'+
 '<p class="small muted" style="text-align:center">First time here? <button class="link" data-act="mode" data-id="up">Create your login</button></p><p class="tiny muted" style="text-align:center"><a href="/">Back to simmonsperformancecoaching.com</a></p></div>'}
function formErr(msg){var err=$("#l-err");err.textContent=msg;err.hidden=!msg}
function formBusy(on){var b=document.querySelector("#view form button[type=submit]");if(b){b.disabled=on;b.classList.toggle("wait",on)}}
function signIn(digits,pass){return sb.auth.signInWithPassword({email:digits+"@phone.invalid",password:pass}).then(function(r){
  if(r.error){formBusy(false);formErr(/invalid/i.test(r.error.message||"")?"Wrong phone number or password.":"Could not log in. Try again.");return}
  U.msg="";U.mode="in";return load().then(function(ok){if(ok)go(U.role==="coach"?"admin":"home")})},function(){formBusy(false);formErr("No connection. Try again.")})}
function doLogin(){
 var digits=digitsOf($("#l-phone").value),pass=$("#l-pass").value;
 var msg=digits.length!==10?"Enter your 10-digit phone number.":(!pass?"Enter your password.":"");
 if(msg){formErr(msg);return}
 formErr("");formBusy(true);signIn(digits,pass)}
var SIGNUP_ERR={phone:"Enter your 10-digit phone number.",password:"Use a password with at least 8 characters.",weak:"Pick a stronger password.",limited:"Too many tries. Wait an hour and try again.",taken:"That number already has a login. Log in instead.",code:"Connor already set up your account. Enter the sign-up code he sent you.",badcode:"That sign-up code does not match. Check it and try again.",locked:"Too many wrong codes. Text Connor for a new one.",name:"Add your name.",changed:"Something changed. Try again."};
function doSignup(){
 var digits=digitsOf($("#s-phone").value),pass=$("#s-pass").value,name=$("#s-name").value.trim(),code=$("#s-code").value.trim();
 var msg=digits.length!==10?SIGNUP_ERR.phone:(pass.length<8?SIGNUP_ERR.password:"");
 if(msg){formErr(msg);return}
 formErr("");formBusy(true);
 fetch(SB_URL+"/functions/v1/signup",{method:"POST",headers:{"Content-Type":"application/json",apikey:SB_KEY},body:JSON.stringify({phone:digits,password:pass,name:name,code:code})})
  .then(function(r){return r.json().catch(function(){return {error:"server"}})})
  .then(function(j){if(j&&j.ok)return signIn(digits,pass);formBusy(false);formErr(SIGNUP_ERR[j&&j.error]||"Could not create the login. Try again or text Connor.")},function(){formBusy(false);formErr("No connection. Try again.")})}

function vNutrition(){return '<iframe class="guide" src="/portal/fuel/index.html" title="Simmons fuel guide"></iframe>'}
/* ---------- Daily habits, weight log and lesson notes ---------- */
I.drop='<path d="M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z"/>';I.steps='<path d="M3 12h4l3-8 4 16 3-8h4"/>';I.moon='<path d="M20 14.500A8 8 0 1 1 9.500 4a6.500 6.500 0 0 0 10.500 10.500z"/>';
var HAB=[],WTS=[],LESSONS=[],ACT=[],HPEND=0,INSTALL=null,HKEYS=[["water","Water","1 gallon",I.drop],["steps","Steps","10,000",I.steps],["sleep","Sleep","7 hours",I.moon]];
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();INSTALL=e});
function tipSeen(){try{return !!localStorage.getItem("spc-tip")}catch(e){return true}}
function standalone(){return !!((window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone)}
function dstr(off){return Zd(dayStart(off).getTime())}
function fmtShort(ts){var d=new Date(ts);return MON[d.getMonth()]+" "+d.getDate()}
function habDay(cid,day){return HAB.filter(function(x){return x.client===cid&&x.day===day})[0]||{client:cid,day:day,water:false,steps:false,sleep:false}}
function habCount(x){return (x.water?1:0)+(x.steps?1:0)+(x.sleep?1:0)}
function habWeek(cid){var n=0;for(var i=0;i<7;i++)n+=habCount(habDay(cid,dstr(-i)));return n}
/* Days in a row with all three done. Today only counts once it is complete, so the streak does not vanish each morning. */
function habStreak(cid){var n=0,i=habCount(habDay(cid,dstr(0)))===3?0:1;while(n<60&&habCount(habDay(cid,dstr(-i)))===3){n++;i++}return n}
function habitsCard(){var t=habDay(ME,dstr(0)),st=habStreak(ME),dots="";
 for(var i=6;i>=0;i--)dots+='<span class="hd n'+habCount(habDay(ME,dstr(-i)))+(i===0?" today":"")+'"><i></i><small>'+DOW[dayStart(-i).getDay()].charAt(0)+'</small></span>';
 return '<div class="card stack" style="gap:14px"><div class="row spread"><div class="eyebrow">Today\'s three</div>'+(st>1?'<span class="pill">'+st+'-day streak</span>':'')+'</div><div class="habs">'+HKEYS.map(function(k){var on=t[k[0]];return '<button class="hab'+(on?" on":"")+'" data-act="habit" data-id="'+k[0]+'" aria-pressed="'+!!on+'"><span class="hc">'+ico(on?I.check:k[3])+'</span><b>'+k[2]+'</b><small>'+k[1]+'</small></button>'}).join("")+'</div><div class="row spread"><div class="hweek" aria-hidden="true">'+dots+'</div><span class="muted small">'+habWeek(ME)+' of 21 this week</span></div></div>'}
function myWeights(cid){return WTS.filter(function(w){return w.client===cid})}
function wDelta(l){if(l.length<2)return "";var d=Math.round((l[l.length-1].lbs-l[0].lbs)*10)/10;return (d>0?"Up ":d<0?"Down ":"")+Math.abs(d)+" lb since "+fmtShort(l[0].t)}
function spark(l,W,H){if(l.length<2)return "";var lo=Infinity,hi=-Infinity;l.forEach(function(w){lo=Math.min(lo,w.lbs);hi=Math.max(hi,w.lbs)});var pad=Math.max(1,(hi-lo)*.2);lo-=pad;hi+=pad;var t0=l[0].t,span=Math.max(1,l[l.length-1].t-t0);
 var pts=l.map(function(w){return [8+(W-16)*((w.t-t0)/span),8+(H-16)*(1-(w.lbs-lo)/(hi-lo))]}),e=pts[pts.length-1];
 return '<svg class="spark" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Weight over time, from '+l[0].lbs+' to '+l[l.length-1].lbs+' pounds"><polyline fill="none" stroke="#C99A4B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="'+pts.map(function(p){return p[0].toFixed(1)+","+p[1].toFixed(1)}).join(" ")+'"/><circle cx="'+e[0].toFixed(1)+'" cy="'+e[1].toFixed(1)+'" r="5" fill="#141414" stroke="#fff" stroke-width="2"/></svg>'}
function weightCard(){var l=myWeights(ME),last=l[l.length-1],today=last&&last.day===dstr(0);
 return '<div class="card stack" style="gap:10px"><div class="row spread"><div class="eyebrow">Your weight</div>'+(l.length>1?'<span class="muted small">'+wDelta(l)+'</span>':'')+'</div>'+(last?'<div class="wnum">'+last.lbs+'<small> lb · '+(today?"today":fmtShort(last.t))+'</small></div>'+spark(l,300,64):'<p class="muted">Log your weight once a week, first thing in the morning. The trend matters, not one number.</p>')+'<div><button class="btn ghost sm" data-act="w-log">'+(today?"Change today\'s weight":"Log weight")+'</button></div></div>'}
function weightSheet(){var l=myWeights(ME),last=l[l.length-1],today=last&&last.day===dstr(0);
 openSheet('<div class="eyebrow">Progress</div><h2>Log your weight</h2><label class="field" for="w-lbs">Weight in pounds<input id="w-lbs" type="number" inputmode="decimal" step="0.1" min="50" max="700" value="'+(today?last.lbs:"")+'" placeholder="'+(last?last.lbs:"185")+'"></label><p class="err" id="w-err" role="alert" hidden></p><button class="btn block" data-act="w-save">Save</button>'+(today?'<button class="btn ghost block" data-act="w-del">Remove today\'s entry</button>':'')+'<p class="tiny muted" style="text-align:center">Only you and Connor see this.</p>')}
function myLessons(cid){return LESSONS.filter(function(l){return l.client===cid})}
function lessonCard(l,coach){var has=l.covered||l.homework;
 return '<div class="card stack lesson" style="gap:10px"><div class="row spread"><b>'+fmtDay(l.ts)+' · '+fmtTime(l.ts)+'</b><span class="pill line">'+LOCS[l.loc].name+'</span></div>'+(l.covered?'<div><div class="lab">What we covered</div><p class="pre">'+esc(l.covered)+'</p></div>':'')+(l.homework?'<div class="hw"><div class="lab">Homework</div><p class="pre">'+esc(l.homework)+'</p></div>':'')+(has?'':'<p class="muted small">'+(coach?"No note yet.":"Connor has not added notes for this lesson yet.")+'</p>')+(coach?'<div><button class="btn ghost sm" data-act="ln-edit" data-id="'+l.id+'">'+(has?"Edit note":"Write note")+'</button></div>':'')+'</div>'}
function lastLessonCard(){var l=myLessons(ME).filter(function(x){return x.covered||x.homework})[0];if(!l)return "";
 return '<div class="card stack" style="gap:10px"><div class="row spread"><div class="eyebrow">Last lesson</div>'+(l?'<span class="muted small">'+fmtDay(l.ts)+'</span>':'')+'</div>'+(l?(l.homework?'<h3>Your homework</h3><p class="muted clamp pre">'+esc(l.homework)+'</p>':'<h3>What we covered</h3><p class="muted clamp pre">'+esc(l.covered)+'</p>')+'<div><a class="btn ghost sm" href="#curriculum">See all lessons</a></div>':'<p class="muted">After each lesson, Connor adds what you covered and your homework here.</p>')+'</div>'}
function vCurriculum(){var l=myLessons(ME);
 return head("Curriculum","Your <span class=\"gold\">training log.</span>","What you covered in each lesson, and your homework from Connor.")+'<div class="stack">'+(l.length?l.map(function(x){return lessonCard(x,false)}).join(""):'<div class="card"><p class="muted">Your lessons show up here after you train. Connor adds what you covered and your homework.</p></div>')+'<div class="card build-card"><img src="/portal/logo.webp" width="96" height="96" alt=""><div class="stack" style="gap:8px"><div class="row" style="gap:8px"><h3>Technique videos</h3><span class="pill line">Under construction</span></div><p class="muted">SPC guided curriculum to enhance your training. Videos picked for you by Connor are coming soon.</p></div></div><a class="btn block" href="#book">Book a lesson</a></div>'}
/* Coach: lessons from the last week that still need a note. */
function p2(n){return (n<10?"0":"")+n}
function icsStamp(ts){var d=new Date(ts);return ""+d.getFullYear()+p2(d.getMonth()+1)+p2(d.getDate())+"T"+p2(d.getHours())+p2(d.getMinutes())+"00"}
function calLink(b){var L=LOCS[b.loc],where=L.name+(b.loc==="online"?"":", "+L.sub.split(" · ")[0]);
 var t=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Simmons Performance Coaching//Portal//EN","BEGIN:VEVENT","UID:spc-lesson-"+b.id+"@simmonsperformancecoaching.com","DTSTART;TZID=America/Chicago:"+icsStamp(b.ts),"DTEND;TZID=America/Chicago:"+icsStamp(b.ts+HOUR),"SUMMARY:Private lesson with Connor","LOCATION:"+where.replace(/,/g,"\\,"),"DESCRIPTION:Reschedule in the portal up to 12 hours before.","BEGIN:VALARM","TRIGGER:-PT2H","ACTION:DISPLAY","DESCRIPTION:Lesson with Connor","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
 return '<a class="btn ghost sm" download="lesson-with-connor.ics" href="data:text/calendar;charset=utf-8,'+encodeURIComponent(t)+'">Add to calendar</a>'}
function agoTxt(at){var m=Math.max(0,Math.round((Date.now()-Date.parse(at))/60000));return m<60?(m<2?"Just now":m+" min ago"):m<1440?Math.round(m/60)+" hr ago":Math.round(m/1440)+(Math.round(m/1440)===1?" day ago":" days ago")}
function activityCard(){var l=ACT.filter(function(x){return client(x.client)}).slice(0,8);if(!l.length)return "";
 var W={booked:"booked",cancelled:"cancelled",paid:"sent a payment"};
 return '<div class="card stack" style="gap:4px"><h3>What changed this week</h3>'+l.map(function(x){var ts=x.starts?P(x.starts):0;return '<div class="kv" style="align-items:center"><span><b>'+esc(client(x.client).name)+'</b> '+W[x.kind]+'<br><span class="muted small">'+(ts?fmtDay(ts)+' · '+fmtTime(ts)+' · '+LOCS[x.loc].name:esc(x.text||""))+'</span></span><span class="muted small" style="white-space:nowrap">'+agoTxt(x.at)+'</span></div>'}).join("")+'</div>'}
function smsTo(c,body){return 'sms:+1'+c.digits+'?&body='+encodeURIComponent(body)}
function offHoursCard(){var n=NOW(),l=BOOK.filter(function(b){return b.ts>n&&client(b.client)&&rawHours(b.loc,new Date(b.ts).getDay()).indexOf(hourOf(b.ts))<0}).sort(function(a,b){return a.ts-b.ts}).slice(0,6);if(!l.length)return "";
 return '<div class="card stack flag" style="gap:4px"><h3>Outside your posted hours</h3><p class="small muted">Still booked. Nothing was changed. Move it or keep it.</p>'+l.map(function(b){return '<div class="kv" style="align-items:center"><span><b>'+esc(client(b.client).name)+'</b><br><span class="muted small">'+fmtDay(b.ts)+' · '+fmtTime(b.ts)+' · '+LOCS[b.loc].name+'</span></span><span class="pill">Check</span></div>'}).join("")+'</div>'}
function remindCard(){var k=dayKey(NOW()+24*HOUR),l=BOOK.filter(function(b){return dayKey(b.ts)===k&&client(b.client)&&client(b.client).digits}).sort(function(a,b){return a.ts-b.ts});if(!l.length)return "";
 return '<div class="card stack" style="gap:4px"><h3>Tomorrow\'s reminders</h3>'+l.map(function(b){var c=client(b.client);return '<div class="kv" style="align-items:center"><span><b>'+esc(c.name)+'</b><br><span class="muted small">'+fmtTime(b.ts)+' · '+LOCS[b.loc].name+'</span></span><a class="btn ghost sm" href="'+smsTo(c,"Hey "+c.name.split(" ")[0]+", see you tomorrow at "+fmtTime(b.ts)+" at "+LOCS[b.loc].name+". Connor")+'">Text reminder</a></div>'}).join("")+'</div>'}
function noteSavedSheet(l){var c=client(l.client);if(!c||!c.digits){closeSheet();toast("Note saved.");return}
 var body="Notes from "+fmtDay(l.ts)+"."+(l.covered?"\n\nWhat we covered: "+l.covered:"")+(l.homework?"\n\nHomework: "+l.homework:"")+"\n\nIt's saved in your portal: https://simmonsperformancecoaching.com/portal/";
 openSheet('<div class="eyebrow">Lesson note</div><h2>Note saved.</h2><p class="muted">'+first(c)+' sees it in their portal. The portal does not notify them, so send a text if you want them to see it now.</p><a class="btn block" href="'+smsTo(c,body)+'">Text it to '+first(c)+'</a><button class="btn ghost block" data-act="close">Done</button>')}
function notesTodo(){var wk=NOW()-7*24*HOUR,l=LESSONS.filter(function(x){return !x.covered&&!x.homework&&x.ts>wk&&client(x.client)}).slice(0,6);
 if(!l.length)return "";
 return '<div class="card stack" style="gap:4px"><h3>Lesson notes to write</h3>'+l.map(function(x){return '<div class="kv" style="align-items:center"><span><b>'+esc(client(x.client).name)+'</b><br><span class="muted small">'+fmtDay(x.ts)+' · '+fmtTime(x.ts)+'</span></span><button class="btn sm" data-act="ln-edit" data-id="'+x.id+'">Write note</button></div>'}).join("")+'</div>'}
function lessonSheet(l){var c=client(l.client)||{name:"Client"};
 openSheet('<div class="eyebrow">Lesson note</div><h2>'+esc(c.name)+'</h2><p class="muted small">'+fmtDay(l.ts)+' · '+fmtTime(l.ts)+' · '+LOCS[l.loc].name+'. '+first(c)+' sees this in their portal.</p><label class="field" for="ln-cov">What we covered<textarea id="ln-cov" maxlength="2000" placeholder="Jab, cross, slip and counter. Half guard sweeps.">'+esc(l.covered)+'</textarea></label><label class="field" for="ln-hw">Homework<textarea id="ln-hw" maxlength="2000" placeholder="3 rounds of shadowboxing, twice this week.">'+esc(l.homework)+'</textarea></label><button class="btn block" data-act="ln-save" data-id="'+l.id+'">Save note</button>')}
function progLine(c){var w=myWeights(c.id),last=w[w.length-1];return '<p class="small muted">Habits '+habWeek(c.id)+' of 21 this week'+(last?' · '+last.lbs+' lb'+(w.length>1?' ('+wDelta(w).split(" since")[0]+')':''):'')+'</p>'}
function progressSheet(c){var w=myWeights(c.id),last=w[w.length-1],ls=myLessons(c.id).slice(0,8),days="";
 for(var i=6;i>=0;i--){var x=habDay(c.id,dstr(-i));days+='<tr><td>'+(i===0?"Today":DAYS[dayStart(-i).getDay()])+'</td>'+HKEYS.map(function(k){return '<td>'+(x[k[0]]?'<span class="yes">'+ico(I.check)+'</span>':'<span class="no">·</span>')+'</td>'}).join("")+'</tr>'}
 openSheet('<div class="eyebrow">Progress</div><h2>'+esc(c.name)+'</h2><div class="stack" style="gap:8px"><div class="row spread"><h3>Weight</h3><span class="muted small">'+(w.length>1?wDelta(w):"")+'</span></div>'+(last?'<div class="wnum">'+last.lbs+'<small> lb · '+fmtShort(last.t)+'</small></div>'+spark(w,300,64):'<p class="muted small">No weight logged yet.</p>')+'</div><div class="stack" style="gap:8px"><div class="row spread"><h3>Habits</h3><span class="muted small">'+habWeek(c.id)+' of 21 in the last 7 days</span></div><table class="htab"><tr><th></th>'+HKEYS.map(function(k){return '<th>'+k[1]+'</th>'}).join("")+'</tr>'+days+'</table></div><div class="stack" style="gap:8px"><h3>Lessons</h3>'+(ls.map(function(x){return lessonCard(x,true)}).join("")||'<p class="muted small">No past lessons yet.</p>')+'</div>')}
function installSheet(){openSheet('<div class="eyebrow">Phone app</div><h2>Add the portal to your home screen</h2><p class="muted">It opens like an app, with the SPC icon.</p><div class="stack" style="gap:10px"><div class="step"><i>1</i>On iPhone, open this page in Safari and tap the Share button.</div><div class="step"><i>2</i>Tap Add to Home Screen, then Add.</div></div><p class="small muted">On Android, tap the menu (three dots) in Chrome, then Add to Home screen.</p><button class="btn block" data-act="close">Got it</button>')}

function vClients(){
 var now=NOW(),h=head("Coach admin","Your <span class=\"gold\">clients.</span>");
 h+='<div class="stack">'+(S.pending.length?'<div class="card stack" style="gap:4px;border:2px solid var(--gold)"><h3>Payments to confirm</h3>'+S.pending.map(function(x){var c=client(x.client)||{name:"Client"};return '<div class="kv" style="align-items:center"><span><b>'+esc(c.name)+' · '+esc(x.name)+' · '+money(x.price)+'</b><br><span class="muted small">'+esc(x.via)+' · </span><button class="link" style="font-size:13px" data-act="shot" data-id="'+x.id+'">View screenshot</button></span><span class="row" style="gap:10px;justify-content:flex-end"><button class="link danger" data-act="pay-no" data-id="'+x.id+'">Not received</button><button class="btn sm" data-act="pay-ok" data-id="'+x.id+'">Confirm and add '+x.n+'</button></span></div>'}).join("")+'</div>':'')+'<div><button class="btn" data-act="c-new">+ Add a client</button></div>'+(CLIENTS.length?'':'<p class="muted">No clients yet. Add your first one, then text them their sign-up code.</p>')+'<div class="agrid">'+CLIENTS.map(function(c){var up=BOOK.filter(function(b){return b.client===c.id&&b.ts>now}),hd=CFG.holds.filter(function(x){return x.client===c.id});
  var invite="Your Simmons Performance client portal is ready. Go to simmonsperformancecoaching.com/portal, tap Create your login, and use sign-up code "+c.code+".";
  return '<div class="card stack" style="gap:12px"><div class="row spread"><div><h3>'+esc(c.name)+'</h3><span class="muted small">'+c.phone+' · </span><button class="link" style="font-size:13px" data-act="c-edit" data-id="'+c.id+'">Edit</button></div>'+(c.balance<=2?'<span class="pill warnp">Running low</span>':'')+'</div>'+
  (c.login?'<p class="small muted">Has a login · <button class="link" style="font-size:13px" data-act="c-reset" data-id="'+c.id+'">Reset login</button></p>':'<div class="weekly"><span class="grow small"><b>No login yet · sign-up code '+esc(c.code)+'</b>'+(c.locked?'Locked after wrong tries. Reset to make a new code.':'They need this code to create their login.')+'</span>'+(c.locked?'<button class="link" data-act="c-reset" data-id="'+c.id+'">Reset</button>':'<a class="link" href="sms:+1'+c.digits+'?&body='+encodeURIComponent(invite)+'">Text it</a>')+'</div>')+
  (c.prices?'<button class="weekly priced" data-act="c-edit" data-id="'+c.id+'"><span class="grow small"><b>Custom pricing</b>'+PACKS.filter(function(p){return c.prices[p.id]}).map(function(p){return esc(p.name)+' '+money(c.prices[p.id])}).join(" · ")+'</span></button>':'')+'<div class="row spread"><span><b>'+plural(c.balance)+' left</b><br><span class="muted small">'+up.length+' booked'+(up[0]?' · next '+fmtDay(up[0].ts):'')+'</span></span><span class="row" style="gap:8px"><button class="round" data-act="bal" data-id="'+c.id+'" data-n="-1" aria-label="Remove a lesson from '+esc(c.name)+'">-</button><button class="round" data-act="bal" data-id="'+c.id+'" data-n="1" aria-label="Add a lesson to '+esc(c.name)+'">+</button></span></div>'+hd.map(function(x){return '<div class="weekly">'+ico(I.repeat)+'<span class="grow small">'+holdText(x)+'<br><span class="muted tiny">'+heldLine(x)+'</span></span></div>'}).join("")+progLine(c)+'<div class="row" style="gap:8px"><button class="btn sm" data-act="pick" data-id="'+c.id+'">Book</button><button class="btn ghost sm" data-act="coach" data-id="'+c.id+'">Send a note</button><button class="btn ghost sm" data-act="progress" data-id="'+c.id+'">Progress</button></div></div>'}).join("")+'</div></div>';
 return h}
function coachSheet(c){
 openSheet('<div class="eyebrow">Send to a client</div><h2>To '+first(c)+'\'s portal</h2><p class="muted small">The note lands on '+first(c)+'\'s Home tab.</p><label class="field" for="c-title">Title<input id="c-title" maxlength="80" placeholder="Your plan for this week"></label><label class="field" for="c-body">Message<textarea id="c-body" maxlength="2000" placeholder="Write what you want '+first(c)+' to see."></textarea></label><button class="btn block" data-act="do-send" data-id="'+c.id+'">Send to portal</button>')}
function payLine(){var z=PAY.zelle?'<div class="kv"><span class="muted">Zelle</span><b>'+esc(PAY.zelle)+'</b></div>':'',c=PAY.cash?'<div class="kv"><span class="muted">Cash App</span><b>'+esc(PAY.cash)+'</b></div>':'';return z||c?'<div>'+z+c+'</div>':''}
/* Card payments go through Stripe: the server makes the checkout page and adds the lessons once it is paid. */
function cardCall(body){return sb.auth.getSession().then(function(r){var t=r.data&&r.data.session&&r.data.session.access_token;if(!t)return {error:"Log in again."};
 return fetch(SB_URL+"/functions/v1/card-checkout",{method:"POST",headers:{"Content-Type":"application/json",apikey:SB_KEY,Authorization:"Bearer "+t},body:JSON.stringify(body)}).then(function(r){return r.json()}).then(function(d){return d||{}},function(){return {error:"No connection. Try again."}})})}
/* Back from Stripe with ?card=<checkout>: make sure the lessons are on, then tidy the address. */
function cardReturn(){var m=location.search.match(/[?&]card=(cs_[A-Za-z0-9_]+)/);if(!m)return Promise.resolve();
 try{history.replaceState(null,"",location.pathname+location.hash)}catch(e){}
 return cardCall({confirm:m[1]}).then(function(d){CARD_MSG=d.result==="paid"||d.result==="already"?"Paid. Your "+plural(d.lessons)+" "+(d.lessons===1?"is":"are")+" added.":(d.result==="unpaid"?"That card payment did not finish. Nothing was charged.":(d.error||"Could not check that payment. Reload in a minute."))})}
function buySheet(p){
 openSheet('<div class="eyebrow">Add lessons</div><h2>'+esc(p.name)+'</h2><div><div class="kv"><span class="muted">Lessons</span><b>'+p.n+'</b></div><div class="kv"><span class="muted">Balance once confirmed</span><b>'+plural(S.balance+p.n)+'</b></div><div class="kv"><span class="muted">Total</span><b>'+money(priceOf(p))+'</b></div></div>'+(PAY.card?'<div class="stack" style="gap:8px"><button class="btn block" data-act="do-card" data-id="'+p.id+'">Pay '+money(priceOf(p))+' by card</button><p class="err" id="card-err" role="alert" hidden></p><p class="tiny muted" style="text-align:center">Secure checkout by Stripe. Your lessons are added as soon as you pay.</p></div><div class="eyebrow" style="text-align:center">Or pay by Zelle or Cash App</div>':'')+'<div class="stack" style="gap:8px"><div class="step"><i>1</i>Send '+money(priceOf(p))+' to Connor</div>'+payLine()+'<label class="opt" for="pay-zelle"><input type="radio" name="pay" id="pay-zelle" value="Zelle" checked>I paid with Zelle</label><label class="opt" for="pay-cash"><input type="radio" name="pay" id="pay-cash" value="Cash App">I paid with Cash App</label></div><div class="stack" style="gap:8px"><div class="step"><i>2</i>Attach the payment screenshot</div><label class="field" for="pay-shot"><input type="file" id="pay-shot" accept="image/*"></label><p class="err" id="pay-err" role="alert" hidden></p></div><button class="btn '+(PAY.card?"ghost ":"")+'block" data-act="do-buy" data-id="'+p.id+'">Send to Connor</button><p class="tiny muted" style="text-align:center">Connor confirms the payment and adds your lessons.</p>')}
/* The fuel guide fills the space between the header and the tab bar and scrolls on its own. */
function fitGuide(){var f=document.querySelector("iframe.guide");if(!f)return;var tabs=$("#tabs"),th=getComputedStyle(tabs).display==="none"?0:tabs.offsetHeight;f.style.height=Math.max(320,window.innerHeight-document.querySelector("header.top").offsetHeight-th)+"px"}
window.addEventListener("resize",fitGuide);

/* ---------- Client views ---------- */
function vHome(){
 var n=upcoming()[0],m=S.inbox[0];
 var h=head("Client portal","Welcome back, <span class=\"gold\">"+first(MY)+".</span>");
 h+='<div class="stack"><div class="grid2">'+balanceCard(true);
 h+='<div class="card next stack" style="gap:10px"><div class="eyebrow">Next lesson</div>'+(n?'<div class="when">'+fmtDay(n.ts)+' · '+fmtTime(n.ts)+'</div><p class="muted row" style="gap:6px">'+ico(I.pin)+LOCS[n.loc].name+', '+LOCS[n.loc].sub.split(" · ")[0]+'</p><div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn ghost sm" href="#book">Change or book another</a>'+calLink(n)+'</div>':'<p>No lesson booked yet.</p><div><a class="btn sm" href="#book">Book a lesson</a></div>')+'</div></div>';
 h+='<div class="grid2">'+habitsCard()+weightCard()+'</div>';var h0=h;h="";
 if(m)h+='<div class="card stack msg'+(m&&m.unread?" unread":"")+'" style="gap:10px"><div class="row spread"><div class="eyebrow">From Connor</div>'+(m&&m.unread?'<span class="pill">New</span>':'')+'</div>'+(m?'<h3>'+esc(m.title)+'</h3><p class="muted clamp">'+esc(m.body)+'</p><div><button class="btn ghost sm" data-act="notes">Read notes</button></div>':'<p class="muted">Nothing from Connor yet.</p>')+'</div>';
 h+=lastLessonCard();
 h=h0+(h?'<div class="grid2">'+h+'</div>':'')+renewCard()+(standalone()||tipSeen()?'':'<div class="note tip"><span><button class="link" data-act="install">Add this portal to your home screen</button></span><button class="link muted" data-act="tip-x" aria-label="Hide this tip">Hide</button></div>')+'<div class="strip"><span>Private 1-on-1</span><span>60-minute lessons</span><span>Reschedule up to 12 hours before</span></div></div>';
 return h}

function seg(on){return '<div class="seg" role="tablist"><button role="tab" class="'+(on==="book"?"on":"")+'" data-act="go" data-id="book">Book a lesson</button><button role="tab" class="'+(on==="packs"?"on":"")+'" data-act="go" data-id="packs">Lesson packs</button></div>'}
function vBook(){
 var L=LOCS[U.loc],h=head("Book",U.resched?"Pick a <span class=\"gold\">new time.</span>":"Book a <span class=\"gold\">lesson.</span>","Every lesson is a private 60 minutes with Connor. In person and online come out of the same pack. You have "+plural(S.balance)+" to book.");
 h+='<div class="stack">'+seg("book");
 if(U.resched)h+='<div class="note">'+ico(I.info)+'<span>Moving your lesson. Your balance does not change. <button class="link" data-act="resched-stop">Keep the original time</button></span></div>';
 var us=U.resched?null:usual();
 if(us)h+='<div class="card usual"><span class="grow"><span class="eyebrow">Your usual time</span><b>'+fmtDay(us.ts)+' · '+fmtTime(us.ts)+'</b><span class="muted small">'+LOCS[us.loc].name+'</span></span><button class="btn sm" data-act="usual" data-id="'+us.ts+'" data-loc="'+us.loc+'">Book it</button></div>';
 h+='<div class="step"><i>1</i>Where</div><div class="locs">'+Object.keys(LOCS).map(function(k){var l=LOCS[k];return '<button class="loc'+(k===U.loc?" on":"")+'" data-act="loc" data-id="'+k+'"><span class="pill '+(k==="online"?"dark":"")+'" style="align-self:flex-start">'+l.tag+'</span><b>'+l.name+'</b><span class="muted small">'+l.sub+'</span></button>'}).join("")+'<button class="loc ask" data-act="inhome"><span class="pill line" style="align-self:flex-start">Ask Connor</span><b>In-home training</b><span class="muted small">Kids and families, at your place</span></button></div>';
 h+='<div class="step"><i>2</i>Day</div><div class="days" role="listbox" aria-label="Day">';
 for(var i=1;i<=SPAN;i++){var d=dayStart(i),n=openCount(U.loc,i);h+='<button class="day'+(i===U.day?" on":"")+(n?"":" off")+'" role="option" aria-selected="'+(i===U.day)+'" data-act="day" data-id="'+i+'"><small>'+DOW[d.getDay()]+'</small><b>'+d.getDate()+'</b><small>'+(n?n+" open":(hoursFor(U.loc,d.getDay()).length?"Full":MON[d.getMonth()]))+'</small></button>'}
 h+='</div>';
 var d0=dayStart(U.day),hrs=hoursFor(U.loc,d0.getDay()),lockedBy=null,nxt=firstOpen(U.loc,U.day+1),anyOpen=openCount(U.loc,U.day);
 function slotBtn(hr){var ts=at(U.day,hr),s=status(ts,U.loc,ME);if(s.st==="locked")lockedBy=s.e.loc;return '<button class="slot'+(s.st==="mine"?" mine":"")+'" '+(s.st!=="open"?"disabled":"")+' data-act="slot" data-id="'+ts+'">'+(s.st==="mine"?"Yours":fmtTime(ts))+'</button>'}
 h+='<div class="step"><i>3</i>Time</div><div class="card stack"><div class="row spread"><h3>'+fmtDay(d0.getTime())+'</h3><span class="pill line">'+L.name+'</span></div>';
 if(!hrs.length)h+='<p class="muted">No lessons at '+L.name+' on '+DAYS[d0.getDay()]+'s.</p>';
 else{
  if(hrs.length>6)h+=[["Morning",0,12],["Afternoon",12,17],["Evening",17,24]].map(function(g){var part=hrs.filter(function(x){return x>=g[1]&&x<g[2]});return part.length?'<div class="stack" style="gap:8px"><span class="glabel">'+g[0]+'</span><div class="slots">'+part.map(slotBtn).join("")+'</div></div>':''}).join("");
  else h+='<div class="slots">'+hrs.map(slotBtn).join("")+'</div>';
  h+='<p class="tiny muted">Crossed-out times are taken. A lesson booked at one place blocks that time everywhere.</p>';
  if(lockedBy)h+='<div class="note warn">'+ico(I.info)+'<span><b>Evening times at '+L.name+' are closed this day.</b> Connor is coaching at '+LOCS[lockedBy].name+' that evening. <a href="'+SMS+'">Contact Connor for potential openings</a>.</span></div>'}
 if(!anyOpen)h+=(nxt?'<button class="btn ghost block" data-act="day" data-id="'+nxt+'">Next open day: '+fmtDay(dayStart(nxt).getTime())+'</button>':'<p class="muted small">No open times at '+L.name+' in the next four weeks. Try another place or message Connor.</p>');
 h+='</div>';
 h+='<a class="direct" href="'+SMS+'">'+ico(I.msg)+'<span><b>Need a lesson today? Message Connor directly.</b><span class="small">Same-day lessons, other times and options are set up by text.</span><span class="small">Text '+PHONE+'</span></span></a>';
 var up=upcoming(),holds=CFG.holds.filter(function(x){return x.client===ME});
 h+='<div class="card"><div class="row spread" style="margin-bottom:14px"><h3>Your upcoming lessons</h3><span class="pill">'+S.balance+' left to book</span></div>';
 holds.forEach(function(hd){h+='<div class="weekly">'+ico(I.repeat)+'<span class="grow"><b>Your weekly time</b><span class="small">'+holdText(hd)+'</span><span class="tiny muted">'+heldLine(hd)+'</span></span><button class="link" data-act="stop-weekly" data-id="'+hd.id+'">Stop</button></div>'});
 h+=(up.length?up.map(bookingItem).join(""):'<p class="muted">Nothing booked. Pick a time above.</p>')+'</div>';
 h+=renewCard();
 h+='<div class="note">'+ico(I.info)+'<span>Reschedule or cancel up to 12 hours before a lesson and it goes right back on your balance. Lessons cannot be booked or moved onto the same day online. Text Connor for those.</span></div></div>';
 return h}

function vPacks(){
 var single=priceOf(pack("p1")),h=head("Book","Lesson <span class=\"gold\">packs.</span>","Add lessons any time. They stack on top of what you already have.");
 h+='<div class="stack">'+seg("packs")+balanceCard(false)+S.declined.map(function(x){return '<div class="note warn">'+ico(I.info)+'<span><b>'+esc(x.name)+' · '+money(x.price)+' was not received.</b> No lessons were added. <a href="'+SMS+'">Text Connor</a> if that is wrong.</span></div>'}).join("")+S.pending.map(function(x){return '<div class="card msg unread stack" style="gap:6px"><div class="row spread"><b>'+esc(x.name)+' · '+money(x.price)+'</b><span class="pill">Waiting on Connor</span></div><p class="small muted">Paid by '+esc(x.via)+'. Screenshot sent. Your '+plural(x.n)+' will show up as soon as Connor confirms.</p></div>'}).join("")+'<div class="packs">'+PACKS.map(function(p){var pr=priceOf(p),save=single*p.n-pr,mine=p.id===S.lastPack,own=pr!==p.price;
  return '<div class="card pack'+(p.best?" best":"")+'"><div class="row" style="gap:6px">'+(p.best?'<span class="pill dark">Most popular</span>':'')+(own?'<span class="pill">Your price</span>':(save>0?'<span class="pill">Save $'+save+'</span>':(p.n===1?'<span class="pill line">'+(p.id==="duo"?"Two people · 75 min":"Pay as you go")+'</span>':'')))+(mine?'<span class="pill line">Your last pack</span>':'')+'</div><h3>'+esc(p.name)+'</h3><div class="price">'+money(pr)+(own?' <s>'+money(p.price)+'</s>':'')+'</div><p class="small muted">'+esc(p.blurb)+(p.n>1?' '+perLesson(pr/p.n)+' a lesson.':'')+'</p><button class="btn '+(p.best?"":"ghost")+' block" data-act="buy" data-id="'+p.id+'">Add '+plural(p.n)+'</button></div>'}).join("")+'</div>';
 h+='<div class="note">'+ico(I.home)+'<span><b>In-home training, kids or groups?</b> Those are set up directly with Connor. <button class="link" data-act="inhome">Contact Connor</button></span></div>';
 h+='<div class="card"><h3 style="margin-bottom:8px">Purchase history</h3>'+(S.history.length?'<table class="hist">'+S.history.map(function(x){return '<tr><td>'+fmtDay(x.d)+'</td><td>'+esc(x.label)+'</td><td>'+money(x.amt)+'</td></tr>'}).join("")+'</table>':'<p class="muted small">Nothing yet. Packs you buy show up here once Connor confirms them.</p>')+'</div></div>';
 return h}

/* ---------- Coach admin ---------- */
function slotLabel(ts,k){var s=status(ts,k,null),st=s.st,lab;
 if(st==="soon")st="open";
 if(ts<NOW()&&st==="open")st="past";
 if(st==="taken"){var c=client(s.e.client),unpaid=s.e.kind==="hold"&&c.balance<1;lab='<b>'+esc(c.name)+'</b>'+(s.e.kind==="hold"||holdFor({ts:ts,loc:k,client:c.id})?' <span class="pill'+(unpaid?" warnp":"")+'">'+(unpaid?"Weekly · no lessons left":"Weekly")+'</span>':'')}
 else if(st==="open")lab='<span class="pill ok">Open</span>';
 else if(st==="closed")lab='<span class="pill line">Closed by you</span>';
 else if(st==="busy")lab='<span class="muted small">In a lesson at '+LOCS[s.e.loc].name+'</span>';
 else if(st==="locked")lab='<span class="pill warnp">Evening lock</span> <span class="muted small">at '+LOCS[s.e.loc].name+'</span>';
 else lab='<span class="muted small">Passed</span>';
 return {st:st,lab:lab}}
function vAdmin(){
 var d0=dayStart(U.aday),o=occ(d0.getTime()),now=NOW(),today=occ(dayStart(0).getTime()).sort(function(x,y){return x.h-y.h});
 var nextL=BOOK.filter(function(b){return b.ts>now})[0],low=CLIENTS.filter(function(c){return c.balance<=2});
 var h=head("Coach admin","Your <span class=\"gold\">schedule.</span>");
 h+='<div class="stack"><div class="stats"><div class="card"><span class="eyebrow">Today</span><b>'+plural(today.length)+'</b></div><div class="card"><span class="eyebrow">Next lesson</span><b>'+(nextL?fmtDay(nextL.ts).split(", ")[0]+' '+fmtTime(nextL.ts):"None")+'</b><span class="muted small">'+(nextL?esc(client(nextL.client).name)+' · '+LOCS[nextL.loc].name:"")+'</span></div><a class="card" href="#clients"><span class="eyebrow">Running low</span><b>'+low.length+' '+(low.length===1?"client":"clients")+'</b><span class="muted small">'+low.map(function(c){return esc(c.name.split(" ")[0])}).join(", ")+'</span></a></div>'+offHoursCard()+remindCard()+notesTodo()+activityCard();
 if(U.pick)h+='<div class="note pick">'+ico(I.info)+'<span><b>Booking for '+esc(client(U.pick).name)+'.</b> Tap any open time. <button class="link" data-act="pick-stop">Stop</button></span></div>';
 h+='<div class="seg" role="tablist"><button role="tab" class="'+(U.aview==="day"?"on":"")+'" data-act="aview" data-id="day">Day</button><button role="tab" class="'+(U.aview==="week"?"on":"")+'" data-act="aview" data-id="week">Week</button></div>';
 if(U.aview==="week"){
  h+='<div class="row spread"><h2>Next 7 days</h2><span class="muted small">Tap a day to manage it</span></div><div class="agrid">';
  for(var w=0;w<7;w++){var dw=dayStart(w),ow=occ(dw.getTime()).sort(function(x,y){return x.h-y.h}),open=0;
   Object.keys(LOCS).forEach(function(k){hoursFor(k,dw.getDay()).forEach(function(hr){if(slotLabel(at(w,hr),k).st==="open")open++})});
   h+='<button class="card wday" data-act="aday" data-id="'+w+'"><span class="row spread"><h3>'+(w===0?"Today":fmtDay(dw.getTime()))+'</h3><span class="pill '+(ow.length?"":"line")+'">'+plural(ow.length)+'</span></span>'+ow.map(function(e){return '<span class="wrow"><span class="t">'+fmtH(e.h)+'</span><span class="s"><b>'+esc(client(e.client).name)+'</b> <span class="muted small">'+LOCS[e.loc].name+'</span></span></span>'}).join("")+'<span class="muted small">'+open+' open '+(open===1?"time":"times")+'</span></button>'}
  return h+'</div></div>'}
 h+='<div class="days" role="listbox" aria-label="Day">';
 for(var i=0;i<SPAN;i++){var d=dayStart(i),n=occ(d.getTime()).length;h+='<button class="day'+(i===U.aday?" on":"")+'" role="option" aria-selected="'+(i===U.aday)+'" data-act="aday" data-id="'+i+'"><small>'+(i===0?"Today":DOW[d.getDay()])+'</small><b>'+d.getDate()+'</b><small>'+(n?n+" booked":MON[d.getMonth()])+'</small></button>'}
 h+='</div><div class="row spread"><h2>'+fmtDay(d0.getTime())+'</h2><span class="pill">'+plural(o.length)+'</span></div><div class="agrid">';
 Object.keys(LOCS).forEach(function(k){var hrs=hoursFor(k,d0.getDay());
  h+='<div class="card"><div class="row spread" style="margin-bottom:6px"><h3>'+LOCS[k].name+'</h3><span class="pill line">'+LOCS[k].tag+'</span></div>';
  if(!hrs.length)h+='<p class="muted small">Closed on '+DAYS[d0.getDay()]+'s. Add times in Hours.</p>';
  else h+='<div class="alist">'+hrs.map(function(hr){var ts=at(U.aday,hr),x=slotLabel(ts,k);
    return '<button class="arow" '+(x.st==="past"||x.st==="busy"?"disabled":"")+' data-act="aslot" data-id="'+ts+'" data-loc="'+k+'"><span class="t">'+fmtH(hr)+'</span><span class="s">'+x.lab+'</span></button>'}).join("")+'</div>';
  h+='</div>'});
 h+='</div></div>';
 return h}
function aslotSheet(ts,loc){
 var s=status(ts,loc,null),t='<div class="eyebrow">'+LOCS[loc].name+'</div><h2>'+fmtDay(ts)+' · '+fmtTime(ts)+'</h2>',k='data-id="'+ts+'" data-loc="'+loc+'"';
 if(s.st==="taken"){var c=client(s.e.client);
  t+='<div><div class="kv"><span class="muted">Client</span><b>'+esc(c.name)+'</b></div><div class="kv"><span class="muted">Phone</span><b>'+c.phone+'</b></div><div class="kv"><span class="muted">Lessons left</span><b>'+c.balance+'</b></div></div>';
  if(s.e.kind==="booking")t+='<button class="btn block" data-act="a-cancel" data-id="'+s.e.id+'">Cancel lesson and return it to '+esc(c.name.split(" ")[0])+'</button>';
  var hd=holdFor({ts:ts,loc:loc,client:c.id});
  if(hd)t+='<p class="small muted">This is '+esc(c.name.split(" ")[0])+'\'s weekly time: '+holdText(hd)+'.</p><button class="btn ghost block" data-act="a-unhold" data-id="'+hd.id+'">Remove the weekly hold</button>'}
 else if(s.st==="closed")t+='<p class="muted">You closed this time. Clients cannot book it.</p><button class="btn block" data-act="a-open" '+k+'>Reopen this time</button>';
 else if(s.st==="locked")t+='<p class="muted">Closed by the evening lock because you have a lesson at '+LOCS[s.e.loc].name+' that evening. Clients see "Contact Connor for potential openings".</p><button class="btn block" data-act="a-unlock" '+k+'>Open '+LOCS[loc].name+' this evening anyway</button>';
 else t+='<label class="field" for="a-client">Client<select id="a-client">'+CLIENTS.map(function(c){return '<option value="'+c.id+'"'+(c.id===U.pick?" selected":"")+'>'+esc(c.name)+' · '+plural(c.balance)+' left</option>'}).join("")+'</select></label><button class="btn block" data-act="a-book" '+k+'>Book this lesson</button><button class="btn ghost block" data-act="a-hold" '+k+'>'+ico(I.repeat)+'Book it every week</button><button class="btn ghost block" data-act="a-close" '+k+'>Close this time</button>';
 openSheet(t)}
var TIMES=[];(function(){for(var h=5;h<=21;h+=.5)TIMES.push(h)})();
function vHours(){
 var h=head("Coach admin","Hours and <span class=\"gold\">rules.</span>","The lesson times clients can book. Tap a time to remove it.");
 h+='<div class="stack">';
 Object.keys(LOCS).forEach(function(k){
  h+='<div class="card"><h3 style="margin-bottom:8px">'+LOCS[k].name+'</h3>'+(k==="online"?'<p class="small muted" style="margin-bottom:6px">Online lessons can be booked at every Fortis and Iron time above. Add online-only times here if you want more.</p>':'')+[1,2,3,4,5,6,0].map(function(d){var hrs=rawHours(k,d);
   return '<div class="hrow"><b>'+DOW[d]+'</b><div class="tchips">'+(hrs.length?hrs.map(function(x){return '<button class="tchip" data-act="h-del" data-loc="'+k+'" data-dow="'+d+'" data-id="'+x+'" aria-label="Remove '+fmtH(x)+'">'+fmtH(x).replace(":00","")+' <span>×</span></button>'}).join(""):'<span class="muted small">'+(k==="online"?(hoursFor(k,d).length?"Gym times":"Closed"):"Closed")+'</span>')+'<button class="tchip add" data-act="h-add" data-loc="'+k+'" data-dow="'+d+'">+ Add</button></div></div>'}).join("")+'</div>'});
 var L=CFG.eveningLock;
 h+='<div class="card stack" style="gap:10px"><h3>Evening lock</h3><label class="opt" for="lock-on"><input type="checkbox" id="lock-on" data-act="lock-toggle" '+(L.on?"checked":"")+'>A lesson at Fortis or Iron from '+fmtH(L.from).replace(":00","")+' on closes the other gym that evening</label><p class="small muted">Clients at the closed gym see "Contact Connor for potential openings". You can reopen a single evening from Schedule.</p></div>';
 h+='<div class="card stack" style="gap:10px"><div class="row spread"><h3>Weekly holds</h3><button class="btn sm" data-act="hold-new">Add a hold</button></div>'+(CFG.holds.length?'<div>'+CFG.holds.map(function(hd){return '<div class="kv"><span><b>'+esc(client(hd.client).name)+'</b><br><span class="muted small">'+holdText(hd)+'<br>'+heldLine(hd)+'</span></span><button class="link danger" data-act="a-unhold" data-id="'+hd.id+'">Remove</button></div>'}).join("")+'</div>':'<p class="muted">No weekly holds.</p>')+'<p class="small muted">A hold books the same time every week while the client has lessons. When they run out it keeps the time one more week, then opens it to others.</p></div>';
 h+='<details class="card ai"><summary><h3>Edit settings as text</h3><span class="small muted">For you or your AI assistant</span></summary><div class="stack" style="gap:10px;margin-top:14px"><p class="small muted">The lesson hours and evening lock as one block of text. Copy it to your AI, ask for a change in plain words, paste the result back and apply. Times are 24-hour decimals: 6.5 is 6:30 AM, 18 is 6:00 PM. Days run 0 (Sunday) to 6 (Saturday).</p><label class="field" for="cfg-text">Settings<textarea id="cfg-text" spellcheck="false" style="min-height:260px;font-family:ui-monospace,Menlo,monospace;font-size:13px">'+esc(JSON.stringify({hours:CFG.hours,eveningLock:{on:CFG.eveningLock.on,from:CFG.eveningLock.from}},null,1))+'</textarea></label><div class="row"><button class="btn sm" data-act="cfg-apply">Apply settings</button><button class="btn ghost sm" data-act="cfg-copy">Copy</button></div></div></details>';
 h+='<div class="card stack" style="gap:10px"><h3>Getting paid</h3><p class="small muted">Clients see these when they buy a pack, then send you a screenshot to confirm.</p><label class="field" for="pd-zelle">Zelle (phone or email)<input id="pd-zelle" maxlength="80" value="'+esc(PAY.zelle)+'"></label><label class="field" for="pd-cash">Cash App<input id="pd-cash" maxlength="80" value="'+esc(PAY.cash)+'"></label><div><button class="btn sm" data-act="pay-save">Save</button></div><div class="kv" style="align-items:center"><span><b>Card payments</b><br><span class="muted small">'+(PAY.card?"On. Clients can pay by card through Stripe and their lessons are added right away, with nothing for you to confirm.":"Off. Clients pay by Zelle or Cash App.")+'</span></span><button class="btn sm'+(PAY.card?" ghost":"")+'" style="flex:none;white-space:nowrap" data-act="card-toggle">'+(PAY.card?"Turn off":"Turn on")+'</button></div>'+(S.cards.length?'<div><div class="eyebrow">Latest card payments</div>'+S.cards.map(function(x){return '<div class="kv"><span>'+esc((client(x.client)||{name:"Client"}).name)+' · '+esc(x.name)+'<br><span class="muted small">'+fmtDay(Date.parse(x.decided))+'</span></span><b>'+money(x.price)+'</b></div>'}).join("")+'</div>':'')+'</div></div>';
 return h}
/* ---------- Routing and chrome ---------- */
var NAV={client:[["home","Home",I.home],["book","Book",I.cal],["nutrition","Nutrition",I.leaf],["curriculum","Curriculum",I.vid]],
         coach:[["admin","Schedule",I.cal],["hours","Hours",I.clock],["clients","Clients",I.people]]};
var VIEWS={home:vHome,book:vBook,packs:vPacks,nutrition:vNutrition,curriculum:vCurriculum,admin:vAdmin,hours:vHours,clients:vClients};
var COACH={admin:1,hours:1,clients:1},ALIAS={schedule:"book",lessons:"packs",videos:"curriculum"};
function route(){
 if(!U.role)return "login";
 var r=location.hash.replace("#","");r=ALIAS[r]||r;
 if(U.role==="coach")return COACH[r]?r:"admin";
 return VIEWS[r]&&!COACH[r]?r:"home"}
function go(r){if(location.hash.replace("#","")!==r)location.hash=r;else render()}
function chrome(r){
 var tab=r==="packs"?"book":r,items=U.role?NAV[U.role]:[],u=U.role==="client"?unread():0;
 $("#desk").innerHTML=items.map(function(n){return '<a href="#'+n[0]+'"'+(n[0]===tab?' class="on"':'')+'>'+n[1]+'</a>'}).join("");
 var tabs=$("#tabs");tabs.hidden=!U.role;tabs.style.gridTemplateColumns="repeat("+(items.length||1)+",1fr)";
 tabs.innerHTML=items.map(function(n){return '<a href="#'+n[0]+'"'+(n[0]===tab?' class="on"':'')+'>'+ico(n[2])+n[1]+(n[0]==="home"&&u?'<i class="dot">'+u+'</i>':'')+'</a>'}).join("");
 var who=$("#who");who.hidden=!U.role;
 if(U.role)who.innerHTML='<span>'+esc(MY.name)+'</span><span class="avatar">'+esc(MY.name.split(" ").map(function(w){return w.charAt(0)}).join("").slice(0,2).toUpperCase())+'</span>';
 $("#brandsub").textContent=U.role==="coach"?"COACH ADMIN":"CLIENT PORTAL";
 document.body.classList.toggle("out",!U.role);document.body.classList.toggle("guide",r==="nutrition")}
function render(keep){var r=route(),y=window.scrollY,v=$("#view");
 if(!BOOTED){v.innerHTML='<div class="login"><img src="/portal/logo.webp" width="112" height="112" alt=""><p class="muted" style="text-align:center">Loading your portal…</p></div>';document.body.classList.add("out");return}
 /* the fuel guide is its own page in a frame: leave it alone on refresh so it does not reload */
 if(!(r==="nutrition"&&v.querySelector("iframe.guide")))v.innerHTML=r==="login"?vLogin():VIEWS[r]();chrome(r);fitGuide();
 window.scrollTo(0,keep?y:0);
 var on=document.querySelector(".day.on");if(on)on.parentNode.scrollLeft=Math.max(0,on.offsetLeft-on.parentNode.offsetLeft-20)}
/* ---------- Client sheets ---------- */
function confirmSlot(ts){
 var L=LOCS[U.loc],b,d=new Date(ts);
 if(U.resched){b=BOOK.filter(function(x){return x.id===U.resched})[0];
  openSheet('<div class="eyebrow">Reschedule</div><h2>Move your lesson?</h2><div><div class="kv"><span class="muted">From</span><b>'+fmtDay(b.ts)+' · '+fmtTime(b.ts)+'</b></div><div class="kv"><span class="muted">To</span><b>'+fmtDay(ts)+' · '+fmtTime(ts)+'</b></div><div class="kv"><span class="muted">Where</span><b>'+L.name+'</b></div></div><button class="btn block" data-act="do-resched" data-id="'+ts+'">Move lesson</button>');return}
 if(S.balance<1){var p=pack(S.lastPack);openSheet('<div class="eyebrow">Out of lessons</div><h2>Add lessons to book.</h2><p class="muted">You have used every lesson in your pack. Renew and this time will still be here.</p><button class="btn block" data-act="buy" data-id="'+p.id+'">Renew '+p.name+' · '+money(priceOf(p))+'</button><button class="btn ghost block" data-act="go" data-id="packs">See all packs</button>');return}
 openSheet('<div class="eyebrow">Confirm</div><h2>Book this lesson?</h2><div><div class="kv"><span class="muted">When</span><b>'+fmtDay(ts)+' · '+fmtTime(ts)+'</b></div><div class="kv"><span class="muted">Where</span><b>'+L.name+'<br><span class="muted small" style="font-weight:500">'+L.sub.split(" · ")[0]+'</span></b></div><div class="kv"><span class="muted">Uses</span><b>1 lesson · '+(S.balance-1)+' left after</b></div></div>'+(U.loc==="online"?'<p class="small muted">Connor texts you the video link before the lesson.</p>':'')+'<button class="btn block" data-act="do-book" data-id="'+ts+'">Book this lesson</button><button class="btn gold-btn block" data-act="do-weekly" data-id="'+ts+'">'+ico(I.repeat)+'Book it every '+DAYS[d.getDay()]+'</button><p class="tiny muted" style="text-align:center">Weekly holds '+DAYS[d.getDay()]+'s at '+fmtTime(ts)+' for you and books a lesson each week while you have lessons. If you run out, your time is held one more week. Stop any time.</p>')}
function notesSheet(){
 openSheet('<div class="eyebrow">From Connor</div><h2>Your notes</h2>'+(S.inbox.map(function(m){return '<div class="card stack msg'+(m.unread?" unread":"")+'" style="gap:8px"><div class="row spread"><div class="row" style="gap:8px"><span class="pill dark">Note</span>'+(m.unread?'<span class="pill">New</span>':'')+'</div><span class="tiny muted">'+fmtDay(m.d)+'</span></div><h3>'+esc(m.title)+'</h3><p>'+esc(m.body)+'</p></div>'}).join("")||'<p class="muted">Nothing from Connor yet.</p>'));
 markRead();render(true)}
function inhomeSheet(){
 openSheet('<div class="eyebrow">In-home training</div><h2>Training at your place.</h2><p class="muted">Great for kids, families and small groups. Connor sets these up personally, so times and pricing are worked out with you directly.</p><div class="card stack" style="gap:6px"><span class="small muted">Text or call Connor</span><span class="phone">'+PHONE+'</span></div><a class="btn block" href="'+SMS+'">Text Connor</a><p class="tiny muted" style="text-align:center">Tell him who the training is for, their age, and your part of town.</p>')}
function bookedSheet(b){var wk=holdFor(b);
 openSheet('<div class="okmark">'+ico(I.check)+'</div><h2>You are booked.</h2><div><div class="kv"><span class="muted">When</span><b>'+fmtDay(b.ts)+' · '+fmtTime(b.ts)+'</b></div><div class="kv"><span class="muted">Where</span><b>'+LOCS[b.loc].name+'</b></div><div class="kv"><span class="muted">Lessons left</span><b>'+S.balance+'</b></div></div>'+(wk?'':'<button class="btn gold-btn block" data-act="make-weekly" data-id="'+b.id+'">'+ico(I.repeat)+'Make it every '+DAYS[new Date(b.ts).getDay()]+'</button>')+'<button class="btn block" data-act="close">Done</button>')}
function weeklySheet(loc,ts){var dow=new Date(ts).getDay(),h=hourOf(ts),now=NOW(),list=BOOK.filter(function(b){return b.client===ME&&b.loc===loc&&b.ts>now&&new Date(b.ts).getDay()===dow&&hourOf(b.ts)===h});
 openSheet('<div class="okmark">'+ico(I.repeat)+'</div><h2>Your '+DAYS[dow]+'s are set.</h2><p class="muted">'+fmtH(h)+' at '+LOCS[loc].name+', every week.</p><div>'+list.map(function(b){return '<div class="kv"><span>'+fmtDay(b.ts)+'</span><b>Booked</b></div>'}).join("")+'</div><p class="small muted">'+(S.balance>0?"You have "+plural(S.balance)+" left for other times.":"That uses all your lessons. Renew and the next weeks book themselves.")+'</p>'+(S.balance>0?'':'<button class="btn gold-btn block" data-act="buy" data-id="'+S.lastPack+'">Renew '+pack(S.lastPack).name+' · '+money(priceOf(pack(S.lastPack)))+'</button>')+'<button class="btn block" data-act="close">Done</button>')}
function weeklyMsg(n){return n?"Weekly time set. "+plural(n)+" booked.":"Weekly time set. Add lessons and they book themselves."}

function saveHours(hours,on,done){call("save_hours",{p_hours:hours,p_lock_on:on,p_lock_from:CFG.eveningLock.from},done)}
function hoursCopy(){return JSON.parse(JSON.stringify(CFG.hours))}
function myBooking(ts,loc,cid){return BOOK.filter(function(x){return x.ts===ts&&x.loc===loc&&x.client===cid})[0]}
document.addEventListener("submit",function(e){e.preventDefault();if(e.target.id==="loginform")doLogin();else if(e.target.id==="signupform")doSignup()});
document.addEventListener("change",function(e){if(e.target.id==="lock-on"){var on=e.target.checked;saveHours(CFG.hours,on,function(){toast("Evening lock "+(on?"on.":"off."))})}});
document.addEventListener("click",function(e){
 if(e.target.id==="scrim"){closeSheet();return}
 var t=e.target.closest("[data-act]");if(!t)return;var a=t.dataset.act,id=t.dataset.id,loc=t.dataset.loc,b,p,c,n;
 if(a==="close")closeSheet();
 else if(a==="go"){closeSheet();go(id)}
 else if(a==="showpass"){p=$("#"+id);p.type=p.type==="password"?"text":"password";t.textContent=p.type==="password"?"Show":"Hide"}
 else if(a==="mode"){U.mode=id;U.msg="";render()}
 else if(a==="account")openSheet('<div class="eyebrow">Account</div><h2>'+esc(MY.name)+'</h2><div><div class="kv"><span class="muted">Phone</span><b>'+MY.phone+'</b></div><div class="kv"><span class="muted">Signed in as</span><b>'+(U.role==="coach"?"Coach":"Client")+'</b></div></div><label class="field" for="pw-new">New password<input id="pw-new" type="password" autocomplete="new-password" placeholder="At least 8 characters"></label><p class="err" id="pw-err" role="alert" hidden></p><button class="btn ghost block" data-act="pw-save">Change password</button>'+(standalone()?'':'<button class="btn ghost block" data-act="install">Add to your home screen</button>')+'<button class="btn block" data-act="logout">Log out</button>');
 else if(a==="pw-save"){var pw=$("#pw-new").value,pe=$("#pw-err");if(pw.length<8){pe.textContent="Use at least 8 characters.";pe.hidden=false;return}
  sb.auth.updateUser({password:pw}).then(function(r){if(r.error){pe.textContent=/weak|different/i.test(r.error.message||"")?"Pick a different, stronger password.":"Could not change it. Try again.";pe.hidden=false}else{closeSheet();toast("Password changed.")}})}
 else if(a==="logout"){sb.auth.signOut().then(function(){U.role=null;U.pick=null;U.resched=null;CLIENTS=[];BOOK=[];CAL=[];HAB=[];WTS=[];LESSONS=[];ACT=[];S.inbox=[];S.pending=[];closeSheet();render()})}
 else if(a==="notes")notesSheet();
 else if(a==="inhome")inhomeSheet();
 else if(a==="loc"){U.loc=id;if(!openCount(id,U.day))U.day=firstOpen(id)||U.day;render(true)}
 else if(a==="day"){U.day=+id;render(true)}
 else if(a==="slot")confirmSlot(+id);
 else if(a==="usual"){U.loc=loc;confirmSlot(+id)}
 else if(a==="do-book"||a==="do-weekly"){var ts=+id,l=U.loc,wk=a==="do-weekly";
  call("book_lesson",{p_loc:l,p_starts:Z(ts),p_weekly:wk},function(){if(wk)weeklySheet(l,ts);else{b=myBooking(ts,l,ME);if(b)bookedSheet(b);else{closeSheet();toast("Booked.")}}})}
 else if(a==="make-weekly"){b=BOOK.filter(function(x){return x.id===+id})[0];if(b)call("make_weekly",{p_booking:b.id},function(){weeklySheet(b.loc,b.ts)})}
 else if(a==="stop-weekly")call("stop_weekly",{p_hold:+id},function(){toast("Weekly time stopped. Lessons already booked stay booked.")});
 else if(a==="resched"){U.resched=+id;b=BOOK.filter(function(x){return x.id===U.resched})[0];if(b){U.loc=b.loc;U.day=firstOpen(b.loc)||1}go("book");toast("Pick a new time")}
 else if(a==="resched-stop"){U.resched=null;render(true)}
 else if(a==="do-resched"){var rid=U.resched;call("move_lesson",{p_booking:rid,p_loc:U.loc,p_starts:Z(+id)},function(){U.resched=null;closeSheet();render(true);toast("Lesson moved.")})}
 else if(a==="cancel"){b=BOOK.filter(function(x){return x.id===+id})[0];if(!b)return;var late=b.ts-NOW()<12*HOUR;
  openSheet('<div class="eyebrow">Cancel</div><h2>Cancel this lesson?</h2><div><div class="kv"><span class="muted">When</span><b>'+fmtDay(b.ts)+' · '+fmtTime(b.ts)+'</b></div><div class="kv"><span class="muted">Your balance</span><b>'+(late?"Lesson is not returned (inside 12 hours)":"1 lesson goes back on your balance")+'</b></div></div><button class="btn block" data-act="do-cancel" data-id="'+b.id+'">Cancel lesson</button><button class="btn ghost block" data-act="close">Keep it</button>')}
 else if(a==="do-cancel"){var was=S.balance;call("cancel_lesson",{p_booking:+id},function(){if(U.resched===+id)U.resched=null;closeSheet();render(true);toast(S.balance>was?"Cancelled. Lesson returned to your balance.":"Cancelled.")})}
 else if(a==="join")toast("Connor texts you the video link before the lesson.");
 else if(a==="buy"){p=pack(id);if(p)buySheet(p)}
 else if(a==="do-buy"){p=pack(id);var shot=$("#pay-shot").files[0],pe2=$("#pay-err"),via=document.querySelector("input[name=pay]:checked").value;
  if(!shot){pe2.textContent="Attach your payment screenshot first.";pe2.hidden=false;return}
  if(BUSY)return;busy(true);pe2.hidden=true;
  shrink(shot).then(function(blob){var name=ME+"/"+uuid()+".jpg";
   return sb.storage.from("payment-shots").upload(name,blob,{contentType:"image/jpeg"}).then(function(r){busy(false);
    if(r.error){pe2.textContent="The screenshot did not upload. Try again.";pe2.hidden=false;return}
    call("send_payment",{p_pack:p.id,p_price:priceOf(p),p_via:via,p_shot:name},function(){closeSheet();toast("Sent. Connor will confirm and add your "+plural(p.n)+".")})})},
   function(){busy(false);pe2.textContent="That file is not a picture this phone can read. Attach a screenshot (PNG or JPG).";pe2.hidden=false})}
 else if(a==="shot"){var q0=S.pending.filter(function(x){return x.id===+id})[0];if(!q0)return;
  sb.storage.from("payment-shots").createSignedUrl(q0.shot,600).then(function(r){if(r.error||!r.data){toast("Could not open the screenshot.");return}
   openSheet('<div class="eyebrow">'+esc(q0.via)+' · '+money(q0.price)+'</div><h2>'+esc((client(q0.client)||{name:"Client"}).name)+'</h2><img src="'+esc(r.data.signedUrl)+'" alt="Payment screenshot" style="width:100%;border-radius:12px;border:1px solid var(--line)"><button class="btn block" data-act="pay-ok" data-id="'+q0.id+'">Confirm and add '+q0.n+'</button><button class="btn ghost block" data-act="pay-no" data-id="'+q0.id+'">Not received</button>')})}
 else if(a==="pay-ok"){var q=S.pending.filter(function(x){return x.id===+id})[0];if(q)call("decide_payment",{p_payment:q.id,p_received:true},function(){closeSheet();toast(plural(q.n)+" added to "+(client(q.client)||{name:"the client"}).name+".")})}
 else if(a==="pay-no")call("decide_payment",{p_payment:+id,p_received:false},function(){closeSheet();toast("Marked not received. No lessons added.")});
 /* coach admin */
 else if(a==="aday"){U.aday=+id;if(U.aview==="week"){U.aview="day";render()}else render(true)}
 else if(a==="aslot")aslotSheet(+id,loc);
 else if(a==="a-book"||a==="a-hold"){c=client($("#a-client").value);if(!c){toast("Add a client first.");return}
  if(c.balance<1){toast(c.name+" has no lessons left. Add lessons in Clients first.");return}
  var hold=a==="a-hold";call("book_lesson",{p_loc:loc,p_starts:Z(+id),p_weekly:hold,p_client:c.id},function(){U.pick=null;closeSheet();render(true);toast(hold?"Weekly time set for "+c.name+".":"Booked for "+c.name+".")})}
 else if(a==="aview"){U.aview=id;render(true)}
 else if(a==="pick"){U.pick=id;U.aview="day";go("admin");toast("Tap an open time for "+client(id).name.split(" ")[0]+".")}
 else if(a==="pick-stop"){U.pick=null;render(true)}
 else if(a==="c-new"||a==="c-edit"){c=a==="c-edit"?client(id):null;
  openSheet('<div class="eyebrow">'+(c?"Edit client":"New client")+'</div><h2>'+(c?esc(c.name):"Add a client")+'</h2><label class="field" for="e-name">Name<input id="e-name" maxlength="60" value="'+(c?esc(c.name):"")+'" placeholder="First and last name"></label><label class="field" for="e-phone">Phone number (their login)<input id="e-phone" type="tel" inputmode="tel" value="'+(c?c.phone:"")+'" placeholder="(214) 555-0100"'+(c&&c.login?" disabled":"")+'></label>'+(c&&c.login?'<p class="tiny muted">To change the number, reset their login first.</p>':'')+'<label class="field" for="e-bal">Lessons left<input id="e-bal" type="number" min="0" max="99" inputmode="numeric" value="'+(c?c.balance:0)+'"></label><details class="pricing"'+(c&&c.prices?" open":"")+'><summary><b>Custom pricing</b><span class="small muted">Leave a box blank for the standard price</span></summary><div class="pgrid">'+PACKS.map(function(p){var v=c&&c.prices&&c.prices[p.id];return '<label class="field" for="e-'+p.id+'">'+esc(p.name)+'<input id="e-'+p.id+'" type="number" min="0" inputmode="numeric" placeholder="'+p.price+'" value="'+(v||"")+'"></label>'}).join("")+'</div></details><p class="err" id="e-err" role="alert" hidden></p><button class="btn block" data-act="c-save" data-id="'+(c?c.id:"")+'">'+(c?"Save changes":"Add client")+'</button>'+(c?'':'<p class="tiny muted" style="text-align:center">They create their own password. You get a sign-up code to text them.</p>'))}
 else if(a==="c-save"){var nm=$("#e-name").value.trim(),dg=digitsOf($("#e-phone").value),er=$("#e-err"),em=!nm?"Enter the client's name.":(dg.length!==10?"Enter a 10-digit phone number.":"");
  if(em){er.textContent=em;er.hidden=false;return}
  var bal=Math.max(0,Math.min(99,Math.round(+$("#e-bal").value)||0)),pr={};PACKS.forEach(function(p){var v=Math.round(+$("#e-"+p.id).value);if(v>0&&v!==p.price)pr[p.id]=v});
  call("save_client",{p_client:id||null,p_name:nm,p_phone:dg,p_balance:bal,p_prices:pr},function(){closeSheet();toast(id?"Saved.":nm+" added. Text them their sign-up code.")})}
 else if(a==="c-reset"){c=client(id);openSheet('<div class="eyebrow">Reset login</div><h2>Reset '+first(c)+'\'s login?</h2><p class="muted">'+(c.login?"Their password stops working. ":"")+'They get a new sign-up code and create a new login with it. Lessons and bookings stay as they are.</p><button class="btn block" data-act="do-reset" data-id="'+c.id+'">Reset login</button><button class="btn ghost block" data-act="close">Keep it</button>')}
 else if(a==="do-reset")call("reset_client_login",{p_client:id},function(){closeSheet();toast("Login reset. Text them the new sign-up code.")});
 else if(a==="a-cancel"){b=BOOK.filter(function(x){return x.id===+id})[0];call("cancel_lesson",{p_booking:+id},function(){closeSheet();toast("Cancelled. Lesson returned"+(b&&client(b.client)?" to "+client(b.client).name:"")+".")})}
 else if(a==="a-unhold")call("stop_weekly",{p_hold:+id},function(){closeSheet();toast("Weekly hold removed.")});
 else if(a==="a-close")call("set_time_closed",{p_loc:loc,p_starts:Z(+id),p_closed:true},function(){closeSheet();toast("Time closed.")});
 else if(a==="a-open")call("set_time_closed",{p_loc:loc,p_starts:Z(+id),p_closed:false},function(){closeSheet();toast("Time reopened.")});
 else if(a==="a-unlock")call("open_evening",{p_loc:loc,p_day:Zd(+id)},function(){closeSheet();toast(LOCS[loc].name+" is open that evening.")});
 else if(a==="h-del"){var hd=hoursCopy();hd[loc][t.dataset.dow]=rawHours(loc,t.dataset.dow).filter(function(x){return x!==+id});saveHours(hd,CFG.eveningLock.on)}
 else if(a==="h-add")openSheet('<div class="eyebrow">'+LOCS[loc].name+'</div><h2>Add a time on '+DAYS[t.dataset.dow]+'s</h2><label class="field" for="h-time">Start time<select id="h-time">'+TIMES.map(function(x){return '<option value="'+x+'">'+fmtH(x)+'</option>'}).join("")+'</select></label><button class="btn block" data-act="h-save" data-loc="'+loc+'" data-dow="'+t.dataset.dow+'">Add time</button>');
 else if(a==="h-save"){var hv=+$("#h-time").value,cur=rawHours(loc,t.dataset.dow),hs=hoursCopy();if(cur.indexOf(hv)<0)cur.push(hv);cur.sort(function(x,y){return x-y});hs[loc]=hs[loc]||{};hs[loc][t.dataset.dow]=cur;saveHours(hs,CFG.eveningLock.on,function(){closeSheet();toast(fmtH(hv)+" added.")})}
 else if(a==="hold-new"){if(!CLIENTS.length){toast("Add a client first.");return}openSheet('<div class="eyebrow">Weekly hold</div><h2>Hold a weekly time</h2><label class="field" for="n-client">Client<select id="n-client">'+CLIENTS.map(function(c){return '<option value="'+c.id+'">'+esc(c.name)+'</option>'}).join("")+'</select></label><label class="field" for="n-loc">Where<select id="n-loc">'+Object.keys(LOCS).map(function(k){return '<option value="'+k+'">'+LOCS[k].name+'</option>'}).join("")+'</select></label><label class="field" for="n-dow">Day<select id="n-dow">'+[1,2,3,4,5,6,0].map(function(d){return '<option value="'+d+'">'+DAYS[d]+'</option>'}).join("")+'</select></label><label class="field" for="n-time">Time<select id="n-time">'+TIMES.map(function(x){return '<option value="'+x+'">'+fmtH(x)+'</option>'}).join("")+'</select></label><button class="btn block" data-act="hold-save">Save hold</button>')}
 else if(a==="hold-save")call("add_weekly",{p_client:$("#n-client").value,p_loc:$("#n-loc").value,p_dow:+$("#n-dow").value,p_hour:+$("#n-time").value},function(){closeSheet();toast("Weekly hold saved.")});
 else if(a==="cfg-apply"){try{var j=JSON.parse($("#cfg-text").value);
   if(!j.hours||typeof j.hours!=="object"||!j.eveningLock)throw new Error("Settings need hours and eveningLock.");
   Object.keys(j.hours).forEach(function(k){if(!LOCS[k])throw new Error("Unknown place: "+k)});
   call("save_hours",{p_hours:j.hours,p_lock_on:!!j.eveningLock.on,p_lock_from:+j.eveningLock.from||17},function(){toast("Settings applied.")})}catch(err){toast("Not applied. "+err.message)}}
 else if(a==="cfg-copy"){var ta=$("#cfg-text");try{navigator.clipboard.writeText(ta.value).then(function(){toast("Settings copied.")},function(){ta.select();toast("Select all and copy.")})}catch(err){ta.select();toast("Select all and copy.")}}
 else if(a==="card-toggle")call("set_card_pay",{p_on:!PAY.card},function(){toast(PAY.card?"Card payments are on.":"Card payments are off.")});
 else if(a==="do-card"){p=pack(id);if(!p||BUSY)return;var ce=$("#card-err");ce.hidden=true;busy(true);
  cardCall({pack:p.id,price:priceOf(p)}).then(function(d){if(d.url){location.href=d.url;return}busy(false);ce.textContent=d.error||"The card page did not open. Try again.";ce.hidden=false;load(true)})}
 else if(a==="pay-save")call("save_pay_details",{p_zelle:$("#pd-zelle").value,p_cashapp:$("#pd-cash").value},function(){toast("Payment details saved.")});
 else if(a==="bal")call("adjust_balance",{p_client:id,p_change:+t.dataset.n},function(){c=client(id);if(c)toast(c.name+" has "+plural(c.balance)+" left.")});
 else if(a==="habit"){var hx=habDay(ME,dstr(0)),hon=!hx[id];if(HAB.indexOf(hx)<0)HAB.push(hx);hx[id]=hon;render(true);var hb=document.querySelector('.hab[data-id="'+id+'"]');if(hb)hb.focus({preventScroll:true});HPEND++;
  sb.rpc("set_habit",{p_key:id,p_on:hon}).then(function(r){HPEND--;if(r.error){fail(r.error);load(true)}else if(!HPEND&&!BUSY){apply(r.data);render(true)}},function(){HPEND--;toast("No connection. Try again.");load(true)})}
 else if(a==="w-log")weightSheet();
 else if(a==="w-save"){var wv=parseFloat($("#w-lbs").value),we=$("#w-err");if(!(wv>=50&&wv<=700)){we.textContent="Enter your weight in pounds.";we.hidden=false;return}
  call("log_weight",{p_lbs:wv},function(){closeSheet();toast("Weight saved.")})}
 else if(a==="w-del")call("log_weight",{p_lbs:null},function(){closeSheet();toast("Removed.")});
 else if(a==="ln-edit"){var le=LESSONS.filter(function(x){return x.id===+id})[0];if(le)lessonSheet(le)}
 else if(a==="ln-save"){var ls=LESSONS.filter(function(x){return x.id===+id})[0];call("save_lesson_note",{p_booking:+id,p_covered:$("#ln-cov").value,p_homework:$("#ln-hw").value},function(){var l2=LESSONS.filter(function(x){return x.id===+id})[0];if(l2)noteSavedSheet(l2);else{closeSheet();toast("Note saved.")}})}
 else if(a==="progress")progressSheet(client(id));
 else if(a==="install"){if(INSTALL){INSTALL.prompt();INSTALL=null;closeSheet()}else installSheet()}
 else if(a==="tip-x"){try{localStorage.setItem("spc-tip","1")}catch(err){}render(true)}
 else if(a==="coach")coachSheet(client(id));
 else if(a==="do-send"){c=client(id);var body=$("#c-body").value.trim(),title=$("#c-title").value.trim();if(!body){toast("Write a message first.");return}
  call("send_note",{p_client:c.id,p_title:title||"A note from Connor",p_body:body},function(){closeSheet();toast("Sent. "+c.name.split(" ")[0]+" sees it on Home.")})}
});
document.addEventListener("keydown",function(e){if(e.key==="Escape")closeSheet()});
window.addEventListener("hashchange",function(){closeSheet();render()});
/* Keep the calendar fresh: reload when the tab comes back and once a minute while it is open. */
function refresh(){if(U.role&&!BUSY&&document.visibilityState==="visible")load(true)}
document.addEventListener("visibilitychange",refresh);setInterval(refresh,60000);
/* Coming back from the card page with the back button: the page was frozen mid-send, so wake it up. */
window.addEventListener("pageshow",function(e){if(e.persisted){busy(false);refresh()}});
render();
sb.auth.getSession().then(function(r){if(r.data&&r.data.session)cardReturn().then(function(){return load()}).then(function(){if(CARD_MSG){toast(CARD_MSG);CARD_MSG=""}});else{BOOTED=true;render()}},function(){BOOTED=true;render()});
})();
