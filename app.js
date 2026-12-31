/* 채움: 화면과 저장 */
"use strict";
var VER='0.3', KEY='chaeum-v1', OLD='hyrox-incheon-2027-v1', TODAY=todayDn(), WIN=14;
var NEW0={type:'single',div:'hyrox-open',g:'M',ag:'ALL',pct:50,kg:null,prof:null,est:'group',race:null,place:'',pain:[],nogear:[],eh:[]};
var store={v:1,events:[],tests:[],body:[],goal:Object.assign({},NEW0),gone:[],imp:null,ready:false};
var ui={tab:'gap',sh:null,gear:true,first:true};
var NM={run:'러닝',ski:'스키에르그',push:'슬레드 푸시',pull:'슬레드 풀',bbj:'버피 브로드 점프',row:'로잉',farm:'파머스 캐리',lunge:'샌드백 런지',wb:'월볼'};
var $=function(i){ return document.getElementById(i); };
function won(w){ var c=w.charCodeAt(w.length-1); return ((c-44032)%28?'을':'를'); }

/* ---------- 저장 ---------- */
function load(){ try{ var s=JSON.parse(localStorage.getItem(KEY)||'null'); if(s){ store=Object.assign(store,s); store.goal=Object.assign({},NEW0,s.goal); } }catch(e){} }
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(store)); return true; }catch(e){ toast('저장하지 못했어요. 휴대폰 저장 공간을 확인해 주세요.'); return false; } }
// 기존 앱(하이록스훈련)의 기록. 읽기만 하고 절대 쓰지 않는다
function oldData(){ try{ var s=JSON.parse(localStorage.getItem(OLD)||'null'); return s&&(s.events||s.tests||s.body||s.goal)?s:null; }catch(e){ return null; } }
function oldNew(s){
  if(!s) return null; var have={}; store.events.concat(store.tests).forEach(function(x){ have[x.id]=1; }); store.gone.forEach(function(x){ have[x]=1; });
  var ev=(s.events||[]).filter(function(e){ return e&&e.id&&e.d&&e.done&&e.tag!=='event'&&!have[e.id]; }), te=(s.tests||[]).filter(function(t){ return t&&t.k&&t.d&&t.s&&!have[t.id||t.k+t.d+t.s]; });
  return {ev:ev,te:te,n:ev.length+te.filter(function(t){ return !ev.some(function(e){ return e.card&&e.card.testId===t.id; }); }).length};
}
function importOld(){
  var s=oldData(), N=oldNew(s); if(!s) return 0; var cp=function(x){ return JSON.parse(JSON.stringify(x)); };
  N.ev.forEach(function(e){ store.events.push(cp(e)); }); N.te.forEach(function(t){ t=cp(t); t.id=t.id||t.k+t.d+t.s; store.tests.push(t); });
  (s.body||[]).forEach(function(b){ if(b&&b.d&&!store.body.some(function(x){ return x.d===b.d; })) store.body.push(cp(b)); });
  if(s.goal&&!store.ready){ var g=cp(s.goal), keep={race:'2027-05-15',place:'인천',pain:store.goal.pain,nogear:store.goal.nogear}; delete g.wk; store.goal=Object.assign({},NEW0,g,keep); }
  store.ready=true; store.imp={d:key(TODAY),n:N.n}; save(); return N.n;
}

/* ---------- 종목별로 채운 정도 ---------- */
function dbl(){ return store.goal.type==='doubles'; }
function need(k){ return RACEVOL[k]*(dbl()&&k!=='run'?.5:1); }
var EXSIM=[[/런지|lunge/i,'lunge'],[/스플릿|불가리안|스텝\s*업|split|step\s*up/i,'lunge'],[/레그\s*프레스|leg\s*press/i,'push'],[/파머스|farmer/i,'farm'],[/월볼|wall\s*ball/i,'wb'],[/슬레드\s*풀|sled\s*pull/i,'pull'],[/슬레드\s*푸시|sled\s*push/i,'push']];
function isSim(e){ return e.card&&(e.card.testId||(Object.keys(MODES).some(function(m){ return e.title===MODES[m].n; })&&store.tests.some(function(t){ return t.d===e.d&&(t.k==='full'||t.k==='half'); }))); }
function evVolume(e){
  var c=e.card||{}, o={v:{},sim:{},mach:false};
  if(!isSim(e)){
    if(c.parts&&c.parts.length) o=classVolume({c:c.cname||e.title||'',p:c.parts},{mach:c.mach,machs:c.machs,team:c.team,on:c.parts.map(function(p){ return p.on; }),lvs:c.parts.map(function(p){ return p.lv; })});
    else if(e.tag!=='lsd'&&e.tag!=='interval'){ (c.rows&&c.rows.length?c.rows:parseRows(c.text||'')).forEach(function(r){ var st=MV2ST[r.mv]||(r.mv==='custom'&&r.st), sm=SIMILAR[r.mv]; if(st){ var a=toAmount(st,r); if(a) o.v[st]=(o.v[st]||0)+a; else o.sim[st]=true; } else if(sm) o.sim[sm]=true; }); }
    if(c.km&&e.tag!=='hike'&&!(o.v.run>=c.km*1000)) o.v.run=(e.tag==='lsd'||e.tag==='interval'?0:(o.v.run||0))+c.km*1000;
    (c.ex||[]).forEach(function(x){ EXSIM.forEach(function(q){ if(q[0].test(x.n||'')) o.sim[q[1]]=true; }); });
  }
  if(c.vol) for(var k in c.vol) o.v[k]=c.vol[k];
  return o;
}
function evState(e,k,vo){ var c=e.card||{}, v=vo||evVolume(e); if(c.fix&&c.fix[k]!=null) return c.fix[k]; var a=v.v[k]||0; return a>=need(k)/2?2:a>0||v.sim[k]?1:0; }
function testVolume(t){
  var o={}; if(t.guess) return o; if(t.k==='5k') o.run=5000; else if(t.k==='10k') o.run=10000; else if(RACEVOL[t.k]) o[t.k]=need(t.k);
  else if(t.k==='full'||t.k==='half'){ var sg=simSegs(t); if(sg) sg.forEach(function(g){ var k=g.i%2?STKEYS[(g.i-1)/2]:'run'; o[k]=(o[k]||0)+(k==='run'?g.a*1000:g.a); }); else if(t.k==='full') KS.forEach(function(k){ o[k]=need(k); }); }
  return o;
}
// 날짜별 합계: {날짜:{종목:{a:분량,s:0|1|2}}}
function dayMap(from,to){
  var D={}; function at(d,k){ D[d]=D[d]||{}; return D[d][k]=D[d][k]||{a:0,s:0,m:false}; }
  store.events.forEach(function(e){ if(!e.done||e.tag==='event') return; var n=keyDn(e.d); if(n<from||n>to) return; var v=evVolume(e); KS.forEach(function(k){ var s=evState(e,k,v); if(!s) return; var x=at(n,k), c=e.card||{}, f=c.fix&&c.fix[k]; if(f==null||(c.vol&&c.vol[k])) x.a+=v.v[k]||0; if(f!=null) x.m=true; x.s=Math.max(x.s,s); }); });
  store.tests.forEach(function(t){ var n=keyDn(t.d); if(n<from||n>to) return; var v=testVolume(t); for(var k in v){ var x=at(n,k); x.a+=v[k]; x.s=Math.max(x.s,1); } });
  for(var d in D) for(var k in D[d]) if(D[d][k].a>=need(k)/2&&!D[d][k].m) D[d][k].s=2;
  return D;
}
function gaps(){
  var D=dayMap(-1e9,TODAY), from=TODAY-WIN+1, o={k:{},full:0,some:0,gap:0,days:0,any:false}, ds=Object.keys(D).map(Number);
  o.any=store.events.some(function(e){ return e.done&&e.tag!=='event'; })||store.tests.some(function(t){ return !t.guess; });
  KS.forEach(function(k){
    var x={k:k,s:0,p:0,last:null,lastFull:null,days:[]};
    ds.forEach(function(d){ var v=D[d][k]; if(!v||!v.s) return; if(x.last==null||d>x.last) x.last=d; if(v.s===2&&(x.lastFull==null||d>x.lastFull)) x.lastFull=d; x.days.push([d,v]); if(d>=from){ x.s=Math.max(x.s,v.s); x.p=Math.max(x.p,v.s===2?1:Math.min(.8,Math.max(.22,v.a/(need(k)/2)))); } });
    x.days.sort(function(a,b){ return b[0]-a[0]; }); o.k[k]=x; o[x.s===2?'full':x.s?'some':'gap']++;
  });
  store.events.forEach(function(e){ var n=keyDn(e.d); if(e.done&&e.tag!=='event'&&n>=from&&n<=TODAY) o.days++; });
  return o;
}

// 기계를 골라 타는 수업인데 무엇을 탔는지 확인하지 않은 것 (기존 앱에서 온 기록)
function askMach(){ var from=TODAY-WIN+1; return store.events.filter(function(e){ var n=keyDn(e.d); return e.done&&n>=from&&n<=TODAY&&e.card&&e.card.parts&&!e.card.machs&&!e.card.mok&&evVolume(e).mach; }).sort(function(a,b){ return a.d<b.d?1:-1; })[0]; }

/* ---------- 추천: 가장 오래 비어 있는 하나만 ---------- */
var PAIN=[['knee','무릎'],['ankle','발목·종아리'],['back','허리'],['shoulder','어깨'],['wrist','손목·팔꿈치']];
var GEAR=[['ski','스키에르그'],['row','로잉 머신'],['sled','슬레드'],['bell','케틀벨·덤벨'],['ball','월볼 공'],['mill','트레드밀']];
var REC={
  run:{g:'mill',p:['knee','ankle'],a:['가볍게 5분 달리기','1km를 대회에서 뛸 빠르기로 달리고 1분 걷기, 2번','남은 시간은 편하게 달리기'],b:['밖에서 5분 가볍게 달리기','3분 빠르게, 1분 걷기를 3번','남은 시간은 편하게 달리기']},
  ski:{g:'ski',p:['shoulder','back'],a:['가볍게 3분 당기기','250m 당기고 1분 쉬기, 4번','팔보다 엉덩이를 접어서 당기기'],b:['고무 밴드를 위에 걸고 아래로 당기기 20번, 4세트','제자리에서 팔을 크게 내리며 앉았다 일어나기 20번, 4세트','세트 사이 45초 쉬기']},
  push:{g:'sled',p:['knee','ankle'],a:['빈 슬레드로 2번 밀어 보기','대회 무게의 절반으로 12.5m씩 4번','대회 무게로 12.5m씩 4번, 사이 90초 쉬기'],b:['꺼진 트레드밀 벨트를 발로 밀기 20초, 8번','없으면 벽을 밀며 제자리 무릎 올리기 30초, 8번','사이 40초 쉬기']},
  pull:{g:'sled',p:['back','shoulder','wrist'],a:['가벼운 무게로 2번 당겨 보기','대회 무게의 절반으로 12.5m씩 4번','대회 무게로 12.5m씩 4번, 사이 90초 쉬기'],b:['케이블이나 밴드를 몸쪽으로 당기기 15번, 5세트','튼튼한 기둥에 수건을 걸고 뒤로 기대어 몸 당기기 10번, 4세트','뒤로 빠르게 걷기 20m, 4번']},
  bbj:{g:null,p:['knee','wrist','ankle','back'],a:['천천히 5번으로 몸 풀기','10m 가고 40초 쉬기, 5번','멀리 뛰기보다 같은 박자로'],b:['천천히 5번으로 몸 풀기','자리가 좁으면 제자리 버피 후 앞으로 1m 뛰고 돌아오기 8번, 5세트','세트 사이 40초 쉬기']},
  row:{g:'row',p:['back','knee'],a:['가볍게 3분 젓기','250m 젓고 1분 쉬기, 4번','다리, 몸통, 팔 순서로 밀기'],b:['덤벨이나 밴드로 몸 숙여 당기기 15번, 4세트','앉았다 일어나기 20번, 4세트','세트 사이 45초 쉬기']},
  farm:{g:'bell',p:['back','wrist','shoulder'],a:['가벼운 무게로 40m 걷기','대회 무게로 50m 걷고 1분 쉬기, 4번','어깨를 내리고 짧고 빠르게 걷기'],b:['무거운 장바구니나 물통을 양손에 들고 40m, 5번','또는 양손에 들고 서서 40초 버티기, 5번','사이 1분 쉬기']},
  lunge:{g:'bell',p:['knee','ankle','back'],a:['맨몸으로 10m 해 보기','샌드백이나 덤벨을 들고 20m, 4번','뒷무릎이 바닥에 닿게, 사이 1분 쉬기'],b:['맨몸 런지로 20걸음, 5세트','익숙하면 책을 넣은 배낭 메기','세트 사이 45초 쉬기']},
  wb:{g:'ball',p:['knee','shoulder'],a:['가벼운 공으로 10번','대회 무게로 15번, 5세트','엉덩이가 무릎보다 낮게, 사이 45초 쉬기'],b:['물통이나 덤벨을 들고 앉았다 일어나며 머리 위로 밀기 15번, 5세트','엉덩이가 무릎보다 낮게','세트 사이 45초 쉬기']}
};
var TIP={run:'첫 1km를 아끼세요. 뒤로 갈수록 다리가 무거워져요.',ski:'팔이 아니라 엉덩이를 접어서 당기고, 일정한 속도를 지키세요.',push:'팔을 펴고 몸을 낮춰 짧은 걸음으로. 멈추지 않는 게 제일 중요해요.',pull:'로프를 몸 뒤로 정리하며 뒤로 걸으세요. 팔보다 체중으로 당겨요.',bbj:'한 걸음 물러서는 버피로 숨을 아끼고, 거리보다 박자를 지키세요.',row:'다리, 몸통, 팔 순서로. 여기서 숨을 고르세요.',farm:'어깨를 내리고 빠르게 걸어 한 번도 내려놓지 마세요.',lunge:'보폭을 일정하게, 뒷무릎은 꼭 바닥에 닿게 하세요.',wb:'지치기 전에 끊어서 쉬세요. 인정받지 못한 개수가 시간을 가장 많이 잡아먹어요.'};
var RANKK=['pull','push','wb','lunge','bbj','ski','row','farm','run'];
function hurts(k){ return REC[k].p.some(function(p){ return store.goal.pain.indexOf(p)>=0; }); }
function pick(G){
  var pool=KS.filter(function(k){ return !hurts(k); }), out={cut:KS.filter(function(k){ return hurts(k)&&G.k[k].s<2; })};
  var c=pool.filter(function(k){ return G.k[k].s===0; }); if(!c.length) c=pool.filter(function(k){ return G.k[k].s===1; });
  c.sort(function(a,b){ var x=G.k[a], y=G.k[b], p=x.s?x.lastFull:x.last, q=y.s?y.lastFull:y.last; return (p==null?-1e9:p)-(q==null?-1e9:q)||RANKK.indexOf(a)-RANKK.indexOf(b); });
  out.k=c[0]||null; return out;
}
function ago(d){ var n=TODAY-d; return n<=0?'오늘':n===1?'어제':n+'일 전'; }
function amtText(k,a){ return (a>=1000&&UNIT[k]==='m'?(Math.round(a/10)/100).toLocaleString('ko-KR')+'km':Math.round(a*10)/10+UNIT[k]); }

/* ---------- 예상 기록 ---------- */
// 더블은 스테이션을 둘이 나눠 하므로 혼자 잰 스테이션 기록을 그대로 쓰지 않는다
function est(){ if(!dbl()) return estModel(); var t=store.tests; store.tests=t.filter(function(x){ return !(x.k in RACEVOL); }); try{ return estModel(); }finally{ store.tests=t; } }
function hasRun(){ return store.tests.some(function(t){ return t.k==='5k'||t.k==='10k'; })||!!(getProf().run&&getProf().run.sec)||!!bestFromRecords().run10||store.tests.some(function(t){ return t.k==='full'; }); }
function snap(){
  var m=est(), gi=goalInfo(), o={t:Math.round(m.total),m:m}, ks=KS.filter(function(k){ return m.src[k]==='측정'||m.src[k]==='시뮬'; }).length;
  o.known=ks; o.pm=ks>=8?.02:ks>=4?.035:ks>=1||hasRun()?.05:.1;
  if(gi&&gi.A.t){ o.n=gi.A.n; o.r=Math.min(gi.A.n,gi.A.t.filter(function(t){ return t<=m.total; }).length+1); o.goal=Math.round(gi.T); }
  return o;
}
function saved(before,name){ var a=snap(), D=a.t-before.t; if(D){ store.goal.eh=(store.goal.eh||[]).concat([{d:key(TODAY),n:name,a:before.t,b:a.t}]).slice(-30); } save(); return D; }

/* ---------- 종목 그림 ---------- */
var PIC={
run:'<circle class="f" cx="31" cy="7.5" r="5"/><path d="M28 16l-6 12 9 6-3 11M22 28l-6 8-11 0M28 17l7 7 7-3M27 16l-10 2-4 7"/>',
ski:'<circle class="f" cx="19" cy="9" r="5"/><path d="M41 4v40M34 44h11M20 17l-7 13 8 5-4 10M20 18l8 6 8-9"/>',
push:'<circle class="f" cx="25" cy="12" r="5"/><path d="M20 19L9 27l8 6-5 11M9 27l-4 9-3 1M20 20l13 2M35 12v31M29 43h16"/>',
pull:'<circle class="f" cx="12" cy="9" r="5"/><path d="M14 17l-4 13 9 5v10M10 30L6 45M14 19l10 5M24 24l11 9M35 34h10v10H35z"/>',
bbj:'<circle class="f" cx="33" cy="8" r="5"/><path d="M29 16l-9 9 8 6-5 7M20 25l-8 3-6 7M29 17l8 4 6-6M8 45h7M22 45h7M36 45h7"/>',
row:'<circle class="f" cx="17" cy="10" r="5"/><path d="M17 18l-3 14 11-6 8 9M17 21l15 3M5 42h39"/><circle cx="39" cy="26" r="5.5"/>',
farm:'<circle class="f" cx="24" cy="7" r="5"/><path d="M24 15v14l-5 16M24 29l6 7v9M24 16l-11 5v8M24 16l11 5v8"/><circle class="f" cx="13" cy="35" r="5.5"/><circle class="f" cx="35" cy="35" r="5.5"/>',
lunge:'<circle class="f" cx="24" cy="7" r="5"/><path stroke-width="8" d="M14 16h20"/><path d="M24 18v13l11 1v13M24 31l-6 11H7"/>',
wb:'<circle class="f" cx="33" cy="7" r="6"/><circle class="f" cx="18" cy="15" r="5"/><path d="M18 23l-2 10 9 3-3 9M16 33l-7 4 1 8M18 24l9-2 3-6"/>'};
function pic(k){ return '<svg class="p" viewBox="0 0 48 48" aria-hidden="true">'+PIC[k]+'</svg>'; }
var LANE='<div class="lane" aria-hidden="true">'+[18,36,54,72,90].map(function(x,i){ return '<i style="left:'+x+'%;--i:'+i+'"></i>'; }).join('')+'</div>';
function band(h){ return '<section class="band">'+LANE+h+'</section>'; }

/* ---------- 공통 화면 ---------- */
var IC={gap:'<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M4 13c3-2 5 2 8 0s5-2 8 0"/></svg>',rec:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',est:'<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9.5 2.5h5"/></svg>',race:'<svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h13l-3 4.5L18 13H5"/></svg>',gear:'<svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>'};
var TABS=[['gap','빠진 운동'],['rec','오늘 기록'],['est','내 예상'],['race','대회 준비']];
function toast(t){ var e=$('toast'); e.textContent=t; e.className='on'; clearTimeout(toast.t); toast.t=setTimeout(function(){ e.className=''; },4200); }
function raceDn(){ return store.goal.race?keyDn(store.goal.race):null; }
function render(){
  var r=raceDn(), d=r!=null?r-TODAY:null;
  $('top').innerHTML='<div><span class="nm">채움</span><span class="dd" aria-label="대회까지 남은 날">'+(d>0&&ui.tab!=='race'?'D-'+d:d===0?'D-DAY':'')+'</span>'+(store.ready?'<button class="ic" data-act="set" aria-label="설정">'+IC.gear+'</button>':'')+'</div>';
  $('tabs').hidden=!store.ready; $('tabs').style.display=store.ready?'':'none';
  $('tabs').innerHTML=TABS.map(function(t){ return '<button data-act="tab" data-t="'+t[0]+'"'+(ui.tab===t[0]?' aria-current="page"':'')+'><span>'+IC[t[0]]+'</span>'+t[1]+'</button>'; }).join('');
  $('page').innerHTML=store.ready?{gap:gapHtml,rec:recHtml,est:estHtml,race:raceHtml}[ui.tab]():startHtml();
}
function sheet(name,keep){ var was=ui.sh; if(name) $('toast').className=''; ui.sh=name; draw(); if(name&&!was){ history.pushState({s:1},''); document.body.style.overflow='hidden'; } if(!name&&was){ document.body.style.overflow=''; if(!keep&&history.state&&history.state.s) history.back(); } }
function draw(){ var s=$('sheet'), box=s.firstChild, top=box&&box.scrollTop||0, same=s.dataset.n===ui.sh; if(!ui.sh){ s.hidden=true; s.innerHTML=''; s.dataset.n=''; return; } s.innerHTML='<div class="sh" role="dialog" aria-modal="true">'+SH[ui.sh]()+'</div>'; s.hidden=false; s.dataset.n=ui.sh; if(same) s.firstChild.scrollTop=top; }
function hd(t){ return '<div class="hd"><h2>'+t+'</h2><button data-act="close" aria-label="닫기">×</button></div>'; }
function seg(act,list,val,x){ return '<div class="seg" '+(x||'')+'>'+list.map(function(o){ return '<button data-act="'+act+'" data-v="'+o[0]+'" aria-pressed="'+(String(o[0])===String(val))+'">'+o[1]+'</button>'; }).join('')+'</div>'; }

/* ---------- 설치 ---------- */
function standalone(){ return window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true; }
function instHtml(){ if(standalone()||ui.done) return ''; return '<section class="card inst"><img src="icon-192.png" alt=""><div><b>앱으로 설치하기</b><div class="sub">'+(ui.inst?'홈 화면에서 바로 열고, 인터넷이 없어도 써요.':/iPhone|iPad/.test(navigator.userAgent)?'공유 버튼을 누르고 홈 화면에 추가를 골라 주세요.':'크롬 오른쪽 위 점 세 개를 누르고 앱 설치를 골라 주세요.')+'</div></div>'+(ui.inst?'<button class="btn hot" data-act="install">지금 설치</button>':'')+'</section>'; }

/* ---------- 1. 빠진 운동 ---------- */
function tanks(G,cls){ return '<div class="tanks'+(cls||'')+'">'+KS.map(function(k,i){ var x=G.k[k], c=x.s===2?'full':x.s?'some':'gap'; return '<button class="tank '+c+'" style="--i:'+i+'" data-act="st" data-k="'+k+'">'+(x.s?'<span class="lv" style="width:'+Math.round(x.p*100)+'%"></span>':'')+'<span class="in">'+pic(k)+'<b>'+NM[k].replace('버피 브로드 점프','버피<br>브로드 점프')+'</b><span class="d num">'+(x.s===2?ago(x.lastFull):x.s?'조금, '+ago(x.last):x.last==null?'빈 곳':ago(x.last))+'</span></span></button>'; }).join('')+'</div>'; }
function gapHtml(){
  var G=gaps(), P=pick(G), h='', N=oldNew(oldData());
  if(raceDn()!=null&&raceDn()<=TODAY&&!store.goal.res) h+='<section class="card"><h2>대회 어땠어요?</h2><p class="sub">실제 기록을 넣으면 예상과 비교하고 다음 목표를 잡아 드려요.</p><button class="btn" data-act="res">대회 기록 넣기</button></section>';
  if(N&&N.n) h+='<section class="card row"><div class="sp"><b>기존 앱에 새 기록 '+N.n+'개</b><div class="sub">그대로 복사해 와요</div></div><button class="lnk" data-act="import">가져오기</button></section>';
  var pre=h; h='';
  if(!G.any) return band('<h1 style="margin-top:14px">최근에 한 수업을<br>하나 올려 보세요</h1><p style="margin:8px 0 6px">체육관 앱의 수업 내용을 캡처해서 올리면, 대회 9개 종목 가운데 무엇이 빠졌는지 보여 드려요.</p>'+addBtns()+tanks(G))+pre+instHtml();
  var rise=ui.first?' rise':'', gp=KS.filter(function(k){ return G.k[k].s===0; });
  h+=band('<div class="score'+(ui.first?' pop':'')+'"><span class="fig" aria-label="9개 중 '+G.full+'개">'+G.full+'<small>/9</small></span><div><p>최근 2주에 충분히 한 종목</p><h1>'+(gp.length?gp.length+'개가<br>비었어요':G.some?G.some+'개만<br>더 하면 돼요':'전부<br>했어요')+'</h1></div></div>'+tanks(G,rise)+'<div class="key"><span>흰색은 충분히 한 종목이에요. 하루에 대회 분량의 절반 이상이면 충분으로 봐요.</span></div>');
  ui.first=false;
  var A=askMach(), ask=''; if(A) ask='<section class="card"><h2>'+md(keyDn(A.d))+' '+esc(recName(A))+'에서 무슨 기계를 탔나요?</h2><p class="sub">기존 앱에는 '+MACH.filter(function(m){ return m[0]===(A.card.mach||'row'); })[0][1]+(({ski:1,bike:1})[A.card.mach]?'로':'으로')+' 적혀 있어요. 실제로 탄 것을 눌러 주세요.</p><div class="chips">'+MACH.map(function(m){ return '<button data-act="setmach" data-id="'+esc(A.id)+'" data-v="'+m[0]+'">'+m[1]+'</button>'; }).join('')+'</div></section>';
  if(P.k){
    var k=P.k, x=G.k[k], R=REC[k], no=R.g&&store.goal.nogear.indexOf(R.g)>=0, eq=ui.gear&&!no, first=x.s===0;
    h+='<section class="next"><div class="top"><div><h2>'+NM[k]+(first?'<br>'+(x.last==null?'아직 기록이 없어요':(TODAY-x.last)+'일째 비었어요'):won(NM[k])+'<br>조금 더 해요')+'</h2><p class="sub" style="margin-top:6px">이번 주는 이것 하나만, 20분이면 돼요.</p></div>'+pic(k)+'</div>'+
      seg('gear',[[1,'기구가 있을 때'],[0,'기구가 없을 때']],eq?1:0,'style="margin-top:12px"')+
      '<ol class="steps">'+(eq?R.a:R.b).map(function(s){ return '<li>'+s+'</li>'; }).join('')+'</ol><button class="btn" data-act="did" data-k="'+k+'">오늘 했어요</button></section>';
  } else if(G.gap+G.some) h+='<section class="card"><h2>오늘은 쉬어도 좋아요</h2><p class="sub">남은 종목이 모두 아프다고 표시한 부위를 써요.</p></section>';
  else h+='<section class="card"><h2>2주 동안 9개를 모두 충분히 했어요</h2><p class="sub">이대로 이어 가면 돼요. 다음 수업도 올려 주세요.</p></section>';
  h+=pre+ask+instHtml(); if(P.cut.length) h+='<p class="sub">아픈 곳을 표시해서 '+P.cut.map(function(k){ return NM[k]; }).join(', ')+'은 추천에서 뺐어요. 통증이 이어지면 병원에서 확인해 보세요.</p>';
  return h+'<div class="g2"><button class="btn two" data-act="share">그림으로 공유</button><button class="btn two" data-act="tab" data-t="rec">운동 기록하기</button></div><p class="sub">최근 2주 기록 '+G.days+'번으로 계산했어요.</p>';
}

/* ---------- 2. 오늘 기록 ---------- */
function addBtns(all){ return '<section><button class="btn" data-act="cap">수업 캡처 올리기</button><div class="g2"><button class="btn two" data-act="runcap">러닝 캡처</button><button class="btn two" data-act="hand">손으로 고르기</button></div>'+(all?'<button class="btn two" data-act="lift">근력 운동 적기</button>':'')+'</section>'; }
function recs(){
  var L=store.events.filter(function(e){ return e.done&&e.tag!=='event'; }).map(function(e){ return {d:e.d,id:e.id,e:e}; });
  store.tests.forEach(function(t){ if(!store.events.some(function(e){ return e.card&&e.card.testId===t.id; })&&!store.events.some(function(e){ return e.done&&e.d===t.d&&isSim(e)&&(t.k==='full'||t.k==='half'); })) L.push({d:t.d,id:t.id,t:t}); });
  return L.sort(function(a,b){ return a.d<b.d?1:a.d>b.d?-1:0; });
}
function recName(e){ var c=e.card||{}; return c.cname?clsName(c.cname):e.title||'운동'; }
function recSum(e){
  var c=e.card||{}, a=[]; if(e.tag==='hike') return c.dur?c.dur+'분':'등산';
  if((e.tag==='lsd'||e.tag==='interval')&&c.km) return c.km+'km'+(c.sec?' · '+fmtT(c.sec)+' · '+fmtT(c.sec/c.km)+'/km':'')+(c.hr?' · 심박 '+c.hr:'');
  var v=evVolume(e); KS.forEach(function(k){ var s=evState(e,k,v); if(s) a.push(NM[k]+(v.v[k]&&(!(c.fix&&c.fix[k]!=null)||(c.vol&&c.vol[k]))?' '+amtText(k,v.v[k]):'')); });
  if(c.ex&&c.ex.length) a=a.concat(c.ex.map(function(x){ return x.n; })); return a.join(', ')||(c.score?'기록 '+c.score:'대회 종목 없음');
}
function dayTx(d){ var n=keyDn(d); return '<em>'+md(n)+'</em>'+DOWK[(dow(n)+7)%7]+'요일'; }
function recHtml(){
  var L=recs(), n=ui.more?200:12, h=band('<h1 style="margin:14px 0 4px">오늘 무슨 운동을<br>했나요?</h1>'+addBtns(1));
  if(GYM.length) h+='<section class="card slim"><details'+(ui.lib?' open':'')+'><summary data-act="lib">애틀릭스 광교점 12월 수업에서 고르기</summary><div class="list">'+GYM.slice().reverse().filter(function(g){ return keyDn(g.d)<=TODAY; }).map(function(g){ var on=store.events.some(function(e){ return e.d===g.d&&e.card&&(e.card.cid===g.id||(e.card.parts&&e.card.cname===g.c)); }), mv=clsMoves(g); return '<button data-act="gym" data-id="'+esc(g.id)+'"><span class="day num">'+dayTx(g.d)+'</span><span class="t"><b>'+esc(clsName(g.c))+'</b><span>'+esc(mv.slice(0,4).join(', '))+(mv.length>4?' 외':'')+'</span></span>'+(on?'<span class="good">기록함</span>':'<span class="sub">들었어요</span>')+'</button>'; }).join('')+'</div></details></section>';
  h+='<section class="card"><h2>지난 기록</h2>'+(L.length?'<div class="list" style="margin-top:6px">'+L.slice(0,n).map(function(x){ return '<button data-act="open" data-id="'+esc(x.id)+'"><span class="day num">'+dayTx(x.d)+'</span><span class="t"><b>'+esc(x.e?recName(x.e):(testMeta(x.t.k)||{n:'측정'}).n+' '+fmtT(x.t.s))+'</b><span>'+esc(x.e?recSum(x.e):'직접 잰 기록')+'</span></span></button>'; }).join('')+'</div>'+(L.length>n?'<button class="lnk" data-act="more">더 보기 ('+(L.length-n)+'개)</button>':''):'<p class="sub">아직 없어요. 최근 2주 수업부터 올리면 빠진 운동이 바로 보여요.</p>')+'</section>';
  return h;
}
// 수업 기록 창
function openClass(list,i,ev,note){
  var c=list[i], c0=ev&&ev.card; ui.f={list:list,i:i,ev:ev||null,note:note||'',d:ev?ev.d:c.d&&keyDn(c.d)<=TODAY?c.d:key(TODAY),machs:c0?(c0.machs||[c0.mach||'row']).slice():[],team:c0&&c0.team!=null?c0.team:null,fix:Object.assign({},c0&&c0.fix),vol:Object.assign({},c0&&c0.vol),tap:{},
    parts:c.p.map(function(p,j){ var o=c0&&c0.parts&&c0.parts[j], lv=partLevels(p,c.c); return o?Object.assign({},p,{on:o.on!==false,lv:o.lv||'',score:o.score||''}):{p:p.p,t:p.t,x:p.x,on:true,lv:defLevel(lv),score:''}; })};
  if(ui.f.team==null) ui.f.team=clsTeam(c)>1; sheet('cls');
}
function clsTeam(c){ return c.p.reduce(function(m,p){ return Math.max(m,teamSize(p.x)); },1); }
function fVol(){ var f=ui.f, c=f.list[f.i], none=!f.machs.length, r=classVolume({c:c.c,p:f.parts},{machs:none?['bike']:f.machs,team:f.team?undefined:false,on:f.parts.map(function(p){ return p.on; }),lvs:f.parts.map(function(p){ return p.lv; })}); r.need=r.mach&&none; return r; }
// 종목마다 숫자 칸 하나와 단추 셋. 숫자를 넣으면 단추가 따라 바뀐다. 러닝만 km로 적는다
var STN=['없음','조금','충분'];
function amtSt(k,a,sim){ return a>=need(k)/2?2:a>0||sim?1:0; }
function amtOf(v,f,k){ return f.vol[k]!=null?f.vol[k]:v.v[k]||0; }
function stOf(v,f,k){ return f.fix[k]!=null?f.fix[k]:amtSt(k,amtOf(v,f,k),v.sim[k]); }
function amtIn(k,a){ return !a?'':k==='run'?String(Math.round(a/10)/100):String(Math.round(a*10)/10); }
function parseAmt(k,t){ var n=parseFloat(String(t).replace(',','.')); if(!(n>0)) return 0; if(k==='run'&&n<100) n*=1000; return Math.min(99999,Math.round(n*10)/10); }
function stRows(v,f){ return KS.map(function(k){ var s=stOf(v,f,k), a=f.vol[k]!=null||f.fix[k]==null?amtOf(v,f,k):0;
  return '<div class="st'+(s?'':' off')+(s&&!a?' ask':'')+'" data-k="'+k+'"><div class="h"><b>'+NM[k]+'</b><span class="amt num">대회 '+amtText(k,need(k))+(!a&&f.fix[k]==null&&v.sim[k]?' · 비슷한 동작을 했어요':'')+'</span></div><label class="nin"><input data-amt="'+k+'" inputmode="decimal" autocomplete="off" maxlength="7" placeholder="직접 입력" value="'+amtIn(k,a)+'" aria-label="'+NM[k]+' 한 양"><i>'+(k==='run'?'km':UNIT[k])+'</i></label>'+seg('fix',STN.map(function(n,i){ return [i,n]; }),s,'data-k="'+k+'" role="group" aria-label="'+NM[k]+'"')+'</div>'; }).join(''); }
function formVol(){ return ui.sh==='cls'?fVol():ui.f.v; }
function typeAmt(el){ var f=ui.f, k=el.dataset.amt, a=parseAmt(k,el.value), v=formVol(); if(a){ f.vol[k]=a; delete f.fix[k]; } else { delete f.vol[k]; f.fix[k]=f.tap[k]||0; }
  var s=stOf(v,f,k), row=el.closest('.st'); row.className='st'+(s?'':' off')+(s&&!a?' ask':''); row.querySelectorAll('.seg button').forEach(function(b){ b.setAttribute('aria-pressed',String(+b.dataset.v===s)); }); }
function tapSt(k,n){ var f=ui.f, v=formVol(); if(!n){ f.fix[k]=0; delete f.vol[k]; delete f.tap[k]; return; } f.tap[k]=n; if(amtSt(k,amtOf(v,f,k),v.sim[k])===n) delete f.fix[k]; else f.fix[k]=n; }
function volCard(card,f){ if(Object.keys(f.vol).length) card.vol=f.vol; else delete card.vol; return card; }
var SH={};
SH.cls=function(){
  var f=ui.f, c=f.list[f.i], v=fVol(), h=hd(f.ev?'기록 고치기':'이 수업이 맞나요?');
  if(f.note) h+='<p class="sub">'+esc(f.note)+'</p>';
  if(f.list.length>1) h+='<div class="chips">'+f.list.map(function(x,i){ return '<button data-act="pickc" data-i="'+i+'" aria-pressed="'+(i===f.i)+'">'+esc(clsName(x.c))+'</button>'; }).join('')+'</div>';
  h+='<div class="card"><b style="font-size:18px">'+esc(clsName(c.c))+'</b><label class="fld" style="margin-top:8px"><span>운동한 날</span><input type="date" id="f-d" value="'+f.d+'" max="'+key(TODAY)+'"></label><details><summary>수업 내용 보기</summary>'+f.parts.map(function(p){ return '<b>'+esc(p.p+'. '+p.t)+'</b><pre>'+esc(p.x)+'</pre>'; }).join('')+'</details></div>';
  if(v.mach) h+='<div class="card"><b>기계는 무엇을 탔나요?</b><div class="sub">섞어 탔으면 여러 개 눌러 주세요</div><div class="chips">'+MACH.map(function(m){ return '<button data-act="mach" data-v="'+m[0]+'" aria-pressed="'+(f.machs.indexOf(m[0])>=0)+'">'+m[1]+'</button>'; }).join('')+'</div></div>';
  if(clsTeam(c)>1) h+='<div class="card"><b>둘 이상이 나눠 한 수업이에요</b>'+seg('team',[[1,'나눠 했어요'],[0,'혼자 다 했어요']],f.team?1:0,'style="margin-top:8px"')+'</div>';
  h+='<div class="card"><b>이만큼 했어요</b><div class="sub" style="margin-bottom:8px">수업 글로 어림한 숫자예요. 다르면 숫자를 눌러 직접 고쳐 주세요. 대회 분량의 절반 이상이면 충분이에요.</div>'+stRows(v,f)+'</div>';
  var L=f.parts.map(function(p,j){ var lv=partLevels(p,c.c), fm=partFmt(p); if(!lv.length) return ''; var cur=lv.filter(function(x){ return x.n===p.lv; })[0]; return '<div style="margin-top:14px"><b>'+esc(p.p+'. '+(partDesc(p)||p.t))+'</b><div style="margin-top:6px">'+seg('lv',lv.map(function(x){ return [x.n,x.n]; }),p.lv,'data-j="'+j+'"')+'</div>'+(cur&&cur.w.length?'<div class="sub">'+esc(cur.w.join(', '))+'</div>':'')+(fm!=='kg'?'<label class="fld" style="margin-top:8px"><span>내 기록 ('+({time:'시간, 예: 18:35',reps:'개수',rounds:'라운드',cal:'칼로리',dist:'거리 m'}[fm]||'선택')+')</span><input data-score="'+j+'" value="'+esc(p.score)+'" inputmode="'+(fm==='text'||fm==='none'?'text':'numeric')+'"></label>':'')+'</div>'; }).join('');
  if(L) h+='<div class="card"><b>무게 단계와 기록</b> <span class="sub">안 적어도 돼요</span>'+L+'</div>';
  return h+'<div class="foot"><button class="btn" data-act="savecls"'+(v.need?' disabled':'')+'>'+(v.need?'기계를 먼저 골라 주세요':'저장')+'</button>'+(f.ev?'<button class="btn two" data-act="del" data-id="'+esc(f.ev.id)+'">'+(ui.del?'한 번 더 누르면 지워요':'이 기록 지우기')+'</button>':'')+'</div>';
};
SH.hand=function(){ var f=ui.f; return hd(f.ev?'기록 고치기':'무엇을 했나요?')+'<div class="card"><label class="fld" style="margin-top:0"><span>운동한 날</span><input type="date" id="f-d" value="'+f.d+'" max="'+key(TODAY)+'"></label><label class="fld"><span>이름 (안 적어도 돼요)</span><input id="f-t" value="'+esc(f.t)+'" maxlength="30"></label></div><div class="card"><b>얼마나 했나요?</b><div class="sub" style="margin-bottom:8px">숫자를 넣거나, 모르면 단추만 눌러도 돼요. 대회 분량의 절반 이상이면 충분이에요.</div>'+stRows(f.v,f)+'</div><div class="foot"><button class="btn" data-act="savehand">저장</button>'+(f.ev?'<button class="btn two" data-act="del" data-id="'+esc(f.ev.id)+'">'+(ui.del?'한 번 더 누르면 지워요':'이 기록 지우기')+'</button>':'')+'</div>'; };
SH.run=function(){ var f=ui.f; return hd(f.ev?'러닝 고치기':'러닝 기록')+(f.note?'<p class="sub">'+esc(f.note)+'</p>':'')+'<div class="card"><label class="fld" style="margin-top:0"><span>달린 날</span><input type="date" id="f-d" value="'+f.d+'" max="'+key(TODAY)+'"></label><div class="g2"><label class="fld"><span>거리 (km)</span><input id="f-km" inputmode="decimal" value="'+(f.km||'')+'"></label><label class="fld"><span>시간 (예: 54:57)</span><input id="f-sec" inputmode="numeric" value="'+(f.sec?fmtT(f.sec):'')+'"></label></div><label class="fld"><span>평균 심박 (안 적어도 돼요)</span><input id="f-hr" inputmode="numeric" value="'+(f.hr||'')+'"></label><div class="fld"><span>어떻게 달렸나요?</span>'+seg('eff',[[5,'편하게'],[8,'힘들게'],[9,'전력으로'],[0,'끊어서']],f.eff)+'</div></div><div class="foot"><button class="btn" data-act="saverun">저장</button>'+(f.ev?'<button class="btn two" data-act="del" data-id="'+esc(f.ev.id)+'">'+(ui.del?'한 번 더 누르면 지워요':'이 기록 지우기')+'</button>':'<button class="btn two" data-act="runcap">캡처로 넣기</button>')+'</div>'; };
SH.lift=function(){ var f=ui.f; return hd(f.ev?'근력 고치기':'근력 운동')+'<div class="card"><label class="fld" style="margin-top:0"><span>운동한 날</span><input type="date" id="f-d" value="'+f.d+'" max="'+key(TODAY)+'"></label><label class="fld"><span>한 줄에 하나씩</span><textarea id="f-x" rows="6" placeholder="스쿼트 80x8, 90x5&#10;데드리프트 100x5&#10;풀업 8, 7, 6">'+esc(f.x)+'</textarea></label><p class="sub" style="margin-top:8px">무게x횟수로 적어 주세요. 스쿼트, 데드리프트, 풀업이 좋아지면 예상 기록에도 들어가요.</p></div><div class="foot"><button class="btn" data-act="savelift">저장</button>'+(f.ev?'<button class="btn two" data-act="del" data-id="'+esc(f.ev.id)+'">'+(ui.del?'한 번 더 누르면 지워요':'이 기록 지우기')+'</button>':'')+'</div>'; };
SH.busy=function(){ return hd('읽는 중이에요')+'<div class="card"><p id="busy">'+esc(ui.busy||'')+'</p><p class="sub">처음에는 글자 읽는 도구를 받느라 조금 걸려요. 사진은 휴대폰 밖으로 나가지 않아요.</p></div>'; };
SH.fail=function(){ return hd('읽지 못했어요')+'<div class="card"><p>'+esc(ui.busy)+'</p></div><button class="btn" data-act="'+(ui.failRun?'runhand':'hand')+'">손으로 적기</button><button class="btn two" data-act="'+(ui.failRun?'runcap':'cap')+'">다른 캡처 올리기</button>'; };
function say(t){ ui.busy=t; var e=$('busy'); if(e) e.textContent=t; }
function readClass(files){
  files=[].slice.call(files,0,6); ui.failRun=false; say('준비하는 중…'); sheet('busy'); var tk=ui.tk=newId();
  return loadTesseract().then(function(T){ return T.createWorker('eng'); }).then(function(w){ var pg=[]; return files.reduce(function(p,f,i){ return p.then(function(){ say((files.length>1?(i+1)+'/'+files.length+'장 ':'')+'읽는 중…'); return loadCanvas(f).then(function(c){ return w.recognize(c).then(function(r){ var L=r.data.lines||[], R=dayRow(c,L); pg.push({d:capDate(c,L),cls:capParse(r.data,c.width,R?R.y+c.width*.08:0)}); }); }); }); },Promise.resolve()).then(function(){ w.terminate(); return mergeCaps(pg); },function(e){ w.terminate(); throw e; }); })
  .then(function(R){ if(ui.tk!==tk||ui.sh!=='busy') return; if(!R.cls.length) throw new Error('empty');
    var L=R.cls.map(function(c){ return matchGym(c,R.d)||{id:'cap'+newId(),d:R.d||key(TODAY),c:c.c,p:c.p}; }), s=/strength/i, wk=L[0].d?dow(keyDn(L[0].d)):0, st=wk===0||wk===2; L.sort(function(a,b){ function r(c){ return /Basic|Race/.test(c.c)?2:s.test(c.c)===st?0:1; } return r(a)-r(b); });
    var dup=store.events.filter(function(e){ return e.d===L[0].d&&e.card&&e.card.cid===L[0].id; })[0]; openClass(L,0,dup,(R.d?'':'날짜를 찾지 못했어요. 운동한 날을 확인해 주세요. ')+(L.length>1?'수업이 '+L.length+'개 보여요. 들은 수업을 골라 주세요.':'')); })
  .catch(function(e){ if(ui.tk!==tk) return; ui.busy=e&&e.message==='load'?'글자 읽는 도구를 받지 못했어요. 인터넷 연결을 확인해 주세요.':'수업 내용을 찾지 못했어요. 운동 이름과 횟수가 보이는 화면인지 확인해 주세요.'; sheet('fail'); });
}
function readRun(files){
  files=[].slice.call(files,0,6); ui.failRun=true; say('준비하는 중…'); var d=ui.sh==='run'&&$('f-d')?$('f-d').value:null; sheet('busy'); var tk=ui.tk=newId();
  return recognizeRunOCR(files,say).then(function(r){ if(ui.tk!==tk||ui.sh!=='busy') return; var o=r.more; if(!o.km&&!o.sec) throw new Error('empty');
    ui.f={d:d||key(TODAY),km:o.km,sec:o.sec,hr:o.hr,more:o,eff:5,note:(o.km?o.km+'km':'')+(o.sec?' · '+fmtT(o.sec):'')+(o.hr?' · 심박 '+o.hr:'')+' 읽었어요. 날짜와 숫자를 확인해 주세요.'}; sheet('run'); })
  .catch(function(e){ if(ui.tk!==tk) return; ui.busy=e&&e.message==='load'?'글자 읽는 도구를 받지 못했어요. 인터넷 연결을 확인해 주세요.':'거리와 시간을 찾지 못했어요. 러닝 요약 화면을 올려 주세요.'; sheet('fail'); });
}
function runForm(e){ var c=e&&e.card||{}; ui.f={ev:e||null,d:e?e.d:key(TODAY),km:c.km,sec:c.sec,hr:c.hr,eff:e?(e.tag==='interval'?0:c.rpe>=9?9:c.rpe>=8?8:5):5,note:''}; ui.del=false; sheet('run'); }
function handForm(e){ var v=e?evVolume(e):{v:{},sim:{}}; ui.f={ev:e||null,d:e?e.d:key(TODAY),t:e?e.title||'':'',fix:Object.assign({},e&&e.card&&e.card.fix),vol:Object.assign({},e&&e.card&&e.card.vol),tap:{},v:v}; ui.del=false; sheet('hand'); }
function exText(ex){ return (ex||[]).map(function(x){ return x.n+' '+(x.s||[]).map(function(s){ return s[0]?s[0]+'x'+s[1]:s[1]; }).join(', '); }).join('\n'); }
function liftForm(e){ ui.f={ev:e||null,d:e?e.d:key(TODAY),x:exText(e&&e.card&&e.card.ex)}; ui.del=false; sheet('lift'); }
function grab(){ var f=ui.f; if(!f) return; if($('f-d')) f.d=$('f-d').value||f.d; if($('f-t')) f.t=$('f-t').value; if($('f-x')) f.x=$('f-x').value; if($('f-km')){ f.km=parseFloat($('f-km').value.replace(',','.'))||null; f.sec=parseT($('f-sec').value); f.hr=parseInt($('f-hr').value,10)||null; } document.querySelectorAll('[data-score]').forEach(function(i){ f.parts[+i.dataset.score].score=i.value.trim(); }); }
function put(ev,name){
  var G0=gaps(), b=snap(), i=store.events.findIndex(function(e){ return e.id===ev.id; }); if(i>=0) store.events[i]=ev; else store.events.push(ev);
  var D=saved(b,name), G=gaps(), nw=KS.filter(function(k){ return G.k[k].s===2&&G0.k[k].s<2; }); ui.first=true; ui.tab='gap'; sheet(null); render(); window.scrollTo(0,0);
  toast((nw.length?nw.map(function(k){ return NM[k]; }).join(', ')+' 충분히 했어요. 9개 중 '+G.full+'개':'저장했어요. 9개 중 '+G.full+'개')+(D?' · 예상 기록 '+fmtT(Math.abs(D))+(D<0?' 빨라졌어요':' 느려졌어요'):''));
}
function newEv(f,tag,title,card){ return Object.assign({},f.ev||{id:newId()},{d:f.d,tag:tag,title:title,done:true,card:card}); }

/* 종목 하나 자세히 */
SH.st=function(){
  var k=ui.k, G=gaps(), x=G.k[k], gi=goalInfo(), m=est(), W=WT[store.goal.g==='W'?'W':'M'][/pro/.test(store.goal.div)?1:0][k], R=REC[k], h=hd(NM[k]);
  h+='<div style="display:grid;grid-template-columns:84px 1fr;gap:16px;align-items:center"><div style="background:var(--hot);color:var(--on);padding:12px;transform:skewX(-7deg)">'+pic(k)+'</div><div><h2>'+(x.s===2?'최근 2주에 충분히 했어요':x.s?'조금 했어요':x.last==null?'아직 기록이 없어요':(TODAY-x.last)+'일째 비었어요')+'</h2><p class="sub">대회에서는 '+(k==='run'?'1km씩 8번':amtText(k,RACEVOL[k]))+(dbl()&&k!=='run'?' (둘이 나눠서)':'')+(W?', '+W:'')+', 지금 예상 시간은 '+fmtT(m[k])+'</p></div></div>';
  h+='<div class="card"><h2>20분 운동</h2>'+(hurts(k)?'<p class="bad" style="margin-top:6px">아프다고 표시한 부위를 쓰는 운동이에요. 오늘은 쉬는 걸 권해요.</p>':'')+'<ol class="steps">'+R.a.map(function(s){ return '<li>'+s+'</li>'; }).join('')+'</ol><details><summary>기구가 없을 때</summary><ol class="steps" style="margin-top:0">'+R.b.map(function(s){ return '<li>'+s+'</li>'; }).join('')+'</ol></details><button class="btn" data-act="did" data-k="'+k+'">오늘 했어요</button></div>';
  h+='<div class="card"><h2>대회에서는</h2><p>'+TIP[k]+'</p></div>';
  if(x.days.length) h+='<div class="card"><h2>했던 날</h2><div class="list">'+x.days.slice(0,8).map(function(d){ return '<div style="min-height:44px"><span class="day num">'+md(d[0])+'</span><span class="t num">'+(d[1].a?'약 '+amtText(k,d[1].a):d[1].m?'직접 표시':'비슷한 동작')+'</span><span class="'+(d[1].s===2?'good':'sub')+'">'+STN[d[1].s]+'</span></div>'; }).join('')+'</div></div>';
  return h;
};
var WT={M:[{push:'152kg (썰매 포함)',pull:'103kg (썰매 포함)',farm:'24kg 2개',lunge:'20kg',wb:'6kg'},{push:'202kg (썰매 포함)',pull:'153kg (썰매 포함)',farm:'32kg 2개',lunge:'30kg',wb:'9kg'}],W:[{push:'102kg (썰매 포함)',pull:'78kg (썰매 포함)',farm:'16kg 2개',lunge:'10kg',wb:'4kg'},{push:'152kg (썰매 포함)',pull:'103kg (썰매 포함)',farm:'24kg 2개',lunge:'20kg',wb:'6kg'}]};

/* ---------- 3. 내 예상 ---------- */
function goalSplit(){ var gi=goalInfo(); return gi?splitAt(gi.G,gi.T):null; }
function grpName(){ var g=store.goal; return (dbl()?'더블 ':'싱글 ')+(/pro/.test(g.div)?'프로 ':'오픈 ')+({M:'남자',W:'여자',X:'혼성'}[g.g])+(g.ag&&g.ag!=='ALL'?' '+g.ag.replace('-','~')+'세':''); }
function estHtml(){
  var s=snap(), m=s.m, g=goalSplit(), h='', rough=s.known<1;
  h+=band('<h1 style="margin-top:14px">지금 대회에 나가면</h1><div class="time pop">'+fmtT(s.t)+'</div><p>'+(hasRun()?fmtT(s.t*(1-s.pm))+'에서 '+fmtT(s.t*(1+s.pm))+' 사이로 봐요. ':'아직 내 기록이 없어 '+(g?grpName()+' 중간 기록으로 본 값이에요. ':'보통 기록으로 본 값이에요. '))+(rough?'종목 기록을 넣으면 더 정확해져요.':'9개 중 '+s.known+'개는 직접 잰 기록이에요.')+'</p><button class="btn" data-act="test">잰 기록 넣기</button>');
  if(g){
    var D=s.t-s.goal, L=KS.map(function(k){ return {k:k,d:m[k]-g[k]}; }).sort(function(a,b){ return b.d-a.d; }), top=L.filter(function(x){ return x.d>5; }).slice(0,3);
    h+='<section class="card"><h2>목표 '+fmtT(s.goal)+(D>0?'까지 '+fmtT(D):'보다 '+fmtT(-D)+' 빨라요')+'</h2><div class="sub">'+grpName()+' 상위 '+store.goal.pct+'% 기록</div>'+seg('pct',[[10,'10%'],[25,'25%'],[50,'50%'],[75,'75%']],store.goal.pct,'style="margin-top:10px"')+(top.length&&D>0?'<p style="margin-top:12px"><b>먼저 줄일 곳</b><br>'+top.map(function(x){ return NM[x.k]+' '+fmtT(x.d); }).join(', ')+'</p>':'')+'</section>';
  }
  h+='<section class="card"><h2>종목별 예상</h2><p class="sub">누르면 잰 기록을 넣을 수 있어요</p><div style="margin-top:8px">'+KS.map(function(k){ var mx=k==='run'?m.run:Math.max.apply(null,STKEYS.map(function(q){ return m[q]; })), w=m[k]/mx*100, gg=g?g[k]/mx*100:null; return '<button class="bar" data-act="test" data-k="'+(k==='run'?'5k':k)+'">'+pic(k)+'<span><b>'+NM[k]+'</b> <span class="sub">'+(m.src[k]==='추정'?'':m.src[k]==='시뮬'?'모의 경기':'직접 잼')+'</span></span><span class="v">'+fmtT(m[k])+'</span><span class="tr"><i style="width:'+w.toFixed(1)+'%"></i>'+(gg!=null&&gg<w?'<u style="left:'+gg.toFixed(1)+'%;width:'+(w-gg).toFixed(1)+'%"></u>':'')+'</span></button>'; }).join('')+'<div class="bar" style="cursor:default"><span></span><b>이동 시간</b><span class="v">'+fmtT(m.rox)+'</span></div></div>'+(g?'<div class="key"><span>주황색은 목표보다 더 걸리는 시간이에요.</span></div>':'')+'</section>';
  if(s.n) h+='<section class="card"><h2>다른 사람과 비교하면</h2><p>인천 2026 '+grpName()+' '+s.n.toLocaleString()+'명 가운데 '+s.r+'번째쯤이에요.</p></section>';
  var eh=(store.goal.eh||[]).slice(-6).reverse(); if(eh.length) h+='<section class="card"><h2>예상이 바뀐 날</h2><div class="list">'+eh.map(function(x){ var d=x.b-x.a; return '<div style="min-height:44px"><span class="day num">'+md(keyDn(x.d))+'</span><span class="t">'+esc(x.n)+'</span><span class="num '+(d<0?'good':'bad')+'">'+fmtT(Math.abs(d))+(d<0?' 빨라짐':' 느려짐')+'</span></div>'; }).join('')+'</div></section>';
  if(dbl()) h+='<p class="sub">더블은 달리기를 둘이 함께 다 뛰고 스테이션은 나눠 해요. 달리기는 느린 쪽 기록으로 넣어 주세요.</p>';
  return h;
}
SH.test=function(){ var f=ui.f, t=testMeta(f.k); return hd('잰 기록 넣기')+'<div class="card"><label class="fld" style="margin-top:0"><span>무엇을 쟀나요?</span><select id="t-k">'+TESTS.filter(function(x){ return x.k!=='half'; }).map(function(x){ return '<option value="'+x.k+'"'+(x.k===f.k?' selected':'')+'>'+(x.k==='full'?'대회 전체 기록':esc(x.l))+'</option>'; }).join('')+'</select></label><div class="g2"><label class="fld"><span>시간 (예: 4:35)</span><input id="t-s" inputmode="numeric" value=""></label><label class="fld"><span>잰 날</span><input type="date" id="t-d" value="'+key(TODAY)+'" max="'+key(TODAY)+'"></label></div><p class="sub" style="margin-top:8px">4분 35초는 4:35 또는 435로 적으면 돼요.</p></div><div class="foot"><button class="btn" data-act="savetest">저장</button></div>'; };
SH.tview=function(){ var t=ui.t, sg=simSegs(t); return hd((testMeta(t.k)||{n:'측정'}).n)+'<div class="card"><div class="time">'+fmtT(t.s)+'</div><p class="sub">'+md(keyDn(t.d))+'</p>'+(sg?'<table style="margin-top:10px">'+sg.map(function(g){ return '<tr><td>'+(g.i%2?NM[STKEYS[(g.i-1)/2]]:'러닝')+'</td><td class="r sub">'+(g.i%2?amtText(STKEYS[(g.i-1)/2],g.a):(Math.round(g.a*100)/100)+'km')+'</td><td class="r">'+fmtT(g.t)+'</td></tr>'; }).join('')+'</table>':'')+'</div><button class="btn two" data-act="del" data-id="'+esc(t.id)+'">'+(ui.del?'한 번 더 누르면 지워요':'이 기록 지우기')+'</button>'; };

/* ---------- 4. 대회 준비 ---------- */
var TK='chaeum-timer', tm=null; try{ tm=JSON.parse(localStorage.getItem(TK)||'null'); }catch(e){}
function tmSave(){ try{ if(tm) localStorage.setItem(TK,JSON.stringify(tm)); else localStorage.removeItem(TK); }catch(e){} }
function raceHtml(){
  var r=raceDn(), d=r!=null?r-TODAY:null, gi=goalInfo(), o=goalSplit(), m=est(), g=store.goal, h='';
  h+=band(d==null?'<h1 style="margin-top:14px">대회 날짜를 정하면<br>남은 날을 세어 드려요</h1><button class="btn" data-act="set">날짜 넣기</button>':d>0?'<h1 style="margin-top:14px">대회까지</h1><div class="time pop">D-'+d+'</div><p>'+esc(g.place?g.place+', ':'')+g.race.slice(0,4)+'년 '+(+g.race.slice(5,7))+'월 '+(+g.race.slice(8))+'일 '+DOWK[dow(r)]+'요일<br>'+grpName()+'</p>':g.res?resHtml(g.res):'<h1 style="margin-top:14px">대회 어땠어요?</h1><button class="btn" data-act="res">대회 기록 넣기</button>');
  h+='<section class="card"><h2>모의 경기</h2><p class="sub">'+(tm?'하던 경기가 있어요.':'러닝과 스테이션을 대회 순서대로 재 봐요. 줄여서 해도 대회 분량으로 바꿔 예상에 넣어요.'+(dbl()?' 더블은 둘이 함께 재 주세요.':''))+'</p>'+(tm?'<button class="btn" data-act="timer">이어서 하기</button>':seg('ratio',[[1,'전체'],[.5,'절반'],[.25,'4분의 1']],ui.ratio||.5,'style="margin-top:10px"')+'<button class="btn" data-act="start">시작 화면 열기</button>')+'</section>';
  var S=o||m, runs=S.runs||[1,1,1,1,1,1,1,1].map(function(){ return S.run/8; }), per=S.rox/16, cum=0;
  h+='<section class="card"><h2>대회 날 시계</h2><p class="sub">'+(o?'목표 '+fmtT(gi.T)+'에 맞춘 시간이에요. ':'지금 예상에 맞춘 시간이에요. ')+'구간이 끝났을 때 시계가 이보다 빠르면 잘 가고 있어요.</p><table style="margin-top:8px"><tr><th>구간</th><th class="r">걸리는 시간</th><th class="r">시계</th></tr>'+SEGNAME.map(function(n,j){ var k=j%2?STKEYS[(j-1)/2]:'run', t=j%2?S[k]:runs[j/2]; cum+=t+per; return '<tr><td>'+(j%2?NM[k]:'러닝 '+(j/2+1))+'</td><td class="r sub">'+fmtT(t)+'</td><td class="r"><b>'+fmtT(cum)+'</b></td></tr>'; }).join('')+'</table><p class="sub" style="margin-top:6px">이동 시간은 구간마다 나눠 넣었어요. 캡처해 두면 편해요.</p></section>';
  h+='<section class="card"><h2>종목별 무게와 요령</h2>'+STKEYS.map(function(k){ var W=WT[g.g==='W'?'W':'M'][/pro/.test(g.div)?1:0][k]; return '<div class="tip">'+pic(k)+'<div><b>'+NM[k]+'</b> <span class="sub num">'+amtText(k,RACEVOL[k])+(W?' · '+W:'')+'</span><br>'+TIP[k]+'</div></div>'; }).join('')+'<p class="sub">무게는 2026년 12월에 확인한 값이에요. 대회 전에 공식 규정을 한 번 더 보세요.</p></section>';
  return h;
}
function resHtml(r){ var d=r.s-r.e; return '<h1 style="margin-top:14px">대회 기록</h1><div class="time pop">'+fmtT(r.s)+'</div><p>'+(Math.abs(d)<30?'예상과 거의 같았어요.':'예상 '+fmtT(r.e)+'보다 '+fmtT(Math.abs(d))+(d<0?' 빨랐어요.':' 늦었어요.'))+'</p><p class="sub">다음 목표는 '+fmtT(r.s*.95)+'(5% 빠르게)부터 잡아 보세요.</p><button class="btn two" data-act="set">다음 대회 날짜 넣기</button>'; }
SH.res=function(){ return hd('대회 기록')+'<div class="card"><label class="fld" style="margin-top:0"><span>전체 시간 (예: 1:28:40)</span><input id="r-s" inputmode="numeric"></label></div><div class="foot"><button class="btn" data-act="saveres">저장</button></div>'; };
function tmStep(i){ var k=i%2?STKEYS[(i-1)/2]:'run', a=SEGQ[i].q*tm.r; return {k:k,a:a,n:i%2?NM[k]:'러닝 '+(i/2+1),q:i%2?(a<20&&k!=='wb'?a+UNIT[k]:amtText(k,a)):Math.round(a*1000)+'m'}; }
SH.timer=function(){
  if(!tm) return hd('모의 경기'); var on=!!tm.t0, i=tm.sp.length, h=hd('모의 경기'); if(i>=16) return h+'<div class="card"><p class="sub">끝났어요</p><div class="time">'+fmtT(tmTotal())+'</div></div><button class="btn" data-act="tsave">저장하고 예상에 넣기</button><button class="btn two" data-act="tundo">마지막 버튼 취소</button>';
  var s=tmStep(i), nx=i<15?tmStep(i+1):null;
  h+='<div style="text-align:center"><p class="sub">'+(i+1)+' / 16</p><h2 style="font-size:34px">'+s.n+'<br>'+s.q+'</h2><div class="run" id="t-lap" style="margin:18px 0 12px">'+fmtT(on?tmLap():0)+'</div><p class="sub num" id="t-all">전체 '+fmtT(on?tmTotal():0)+'</p><p class="sub">'+(nx?'다음은 '+nx.n+' '+nx.q:'마지막이에요')+'</p></div>';
  return h+'<button class="btn hot" style="min-height:110px;font-size:28px" data-act="'+(on?'tnext':'tgo')+'">'+(on?(nx?'끝, 다음':'경기 끝'):'시작')+'</button><div class="g2"><button class="btn two" data-act="tundo"'+(i?'':' disabled')+'>방금 누른 것 취소</button><button class="btn two" data-act="tdrop">'+(ui.del?'한 번 더 누르면 지워요':'그만하기')+'</button></div>';
};
function tmTotal(){ var n=tm.sp.length; return n>=16?tm.sp[15]:(Date.now()-tm.t0)/1000; }
function tmLap(){ return (Date.now()-tm.t0)/1000-(tm.sp[tm.sp.length-1]||0); }
setInterval(function(){ if(ui.sh==='timer'&&tm&&tm.t0&&tm.sp.length<16){ var a=$('t-lap'), b=$('t-all'); if(a) a.textContent=fmtT(Math.floor(tmLap())); if(b) b.textContent='전체 '+fmtT(Math.floor(tmTotal())); } var t=todayDn(); if(t!==TODAY){ TODAY=t; if(!ui.sh) render(); } },500);

/* ---------- 처음 화면과 설정 ---------- */
var AGS=['16-24','25-29','30-34','35-39','40-44','45-49','50-54','55-59','60-64'];
function profHtml(){
  var g=store.goal, G=HX.groups&&HX.groups[g.div+'|'+g.g], ags=G?AGS.filter(function(a){ return G.ags[a]; }):AGS;
  return '<div class="card"><div class="fld" style="margin-top:0"><span>누구와 나가나요?</span>'+seg('p-type',[['single','혼자 (싱글)'],['doubles','둘이 (더블)']],g.type)+'</div><div class="fld"><span>부문</span>'+seg('p-g',[['M','남자'],['W','여자']].concat(dbl()&&!/pro/.test(g.div)?[['X','혼성']]:[]),g.g)+'</div><div class="fld"><span>무게</span>'+seg('p-lv',[['open','오픈 (보통)'],['pro','프로 (무거움)']],/pro/.test(g.div)?'pro':'open')+'</div><label class="fld"><span>나이대</span><select id="p-ag"><option value="ALL">전체</option>'+ags.map(function(a){ return '<option value="'+a+'"'+(a===g.ag?' selected':'')+'>'+a.replace('-','~')+'세</option>'; }).join('')+'</select></label></div>';
}
function startHtml(){
  var s=oldData(), N=oldNew(s), st=ui.st||0, g=store.goal;
  if(s&&!ui.fresh) return band('<h1 style="margin-top:22px">기존 앱의 기록을<br>찾았어요</h1><div class="time pop">'+N.n+'</div><p>하이록스훈련 앱에 저장된 운동 '+N.n+'개와 내 정보를 복사해 올게요. 기존 앱의 기록은 그대로 남아요.</p><button class="btn" data-act="import">가져와서 시작하기</button><button class="btn two" data-act="fresh">새로 시작하기</button>')+instHtml();
  if(st===0) return band('<h1 style="margin-top:22px;font-size:40px">수업은 체육관에서,<br>빠진 건 여기서</h1><p style="margin-top:12px">체육관 수업 캡처를 올리면 대회 9개 종목 가운데 최근 2주 동안 빠진 운동을 찾아 드려요.</p><div class="tanks rise" aria-hidden="true">'+KS.map(function(k,i){ var g=k==='push'||k==='pull'; return '<span class="tank '+(g?'gap':'full')+'" style="--i:'+i+';height:76px">'+(g?'':'<span class="lv" style="width:100%"></span>')+'<span class="in" style="justify-content:center;align-items:center;padding:0">'+pic(k).replace('class="p"','class="p" style="position:static;width:48px;height:48px"')+'</span></span>'; }).join('')+'</div><button class="btn" style="margin-top:22px" data-act="st1">시작하기</button><button class="btn two" data-act="restore">백업 파일로 시작하기</button>')+instHtml()+'<p class="sub">하이록스 준비용 앱이에요. 공식 앱이 아니에요.</p>';
  if(st===1) return band('<p style="margin-top:12px">1 / 2</p><h1>어떤 대회에<br>나가나요?</h1>')+'<div class="card"><label class="fld" style="margin-top:0"><span>대회 날짜 (아직이면 비워 두세요)</span><input type="date" id="p-race" value="'+(g.race||'')+'"></label></div>'+profHtml()+'<button class="btn" data-act="st2">다음</button>';
  return band('<p style="margin-top:12px">2 / 2</p><h1>최근 5km 기록이<br>있나요?</h1>')+'<div class="card"><label class="fld" style="margin-top:0"><span>5km 시간 (예: 27:30)</span><input id="p-5k" inputmode="numeric"></label><p class="sub" style="margin-top:8px">이것만으로는 대략만 알 수 있어요. 모르면 건너뛰어도 돼요.</p></div><button class="btn" data-act="st3">다 됐어요</button><button class="btn two" data-act="st3" data-skip="1">건너뛰기</button>';
}
SH.set=function(){
  var g=store.goal, h=hd('설정'), N=oldNew(oldData());
  h+='<div class="card"><h2>대회</h2><div class="g2"><label class="fld"><span>날짜</span><input type="date" id="p-race" value="'+(g.race||'')+'"></label><label class="fld"><span>장소</span><input id="p-place" value="'+esc(g.place||'')+'" maxlength="12"></label></div></div>'+profHtml()+'<div class="card"><label class="fld" style="margin-top:0"><span>몸무게 kg (안 적어도 돼요)</span><input id="p-kg" inputmode="decimal" value="'+(g.kg||'')+'"></label></div>';
  h+='<div class="card"><h2>지금 아픈 곳</h2><p class="sub">표시한 부위를 쓰는 운동은 추천하지 않아요</p><div class="chips">'+PAIN.map(function(p){ return '<button data-act="pain" data-v="'+p[0]+'" aria-pressed="'+(g.pain.indexOf(p[0])>=0)+'">'+p[1]+'</button>'; }).join('')+'</div></div>';
  h+='<div class="card"><h2>쓸 수 없는 기구</h2><p class="sub">표시하면 기구 없이 하는 방법을 먼저 보여 드려요</p><div class="chips">'+GEAR.map(function(p){ return '<button data-act="nogear" data-v="'+p[0]+'" aria-pressed="'+(g.nogear.indexOf(p[0])>=0)+'">'+p[1]+'</button>'; }).join('')+'</div></div>';
  h+='<div class="card"><h2>기록 지키기</h2><p class="sub">기록은 이 휴대폰 안에만 있어요. 휴대폰을 바꾸기 전에 백업 파일을 받아 두세요.</p><div class="g2"><button class="btn two" data-act="backup">백업 받기</button><button class="btn two" data-act="restore">백업 불러오기</button></div>'+(oldData()?'<button class="btn two" data-act="import"'+(N.n?'':' disabled')+'>'+(N.n?'기존 앱 기록 '+N.n+'개 가져오기':'기존 앱 기록을 모두 가져왔어요')+'</button>':'')+'</div>';
  h+=instHtml();
  return h+'<p class="sub">채움 '+VER+' (이름은 임시). 하이록스 준비용 앱이며 공식 앱이 아니에요. 운동 추천은 참고용이고, 아프면 멈추세요.</p>';
};
function grabProf(){ var g=store.goal; if($('p-race')) g.race=$('p-race').value||null; if($('p-place')) g.place=$('p-place').value.trim(); if($('p-kg')){ var kg=parseFloat($('p-kg').value); g.kg=kg>=30&&kg<=200?kg:null; } if($('p-ag')) g.ag=$('p-ag').value; if(g.res&&g.race!==g.res.race) delete g.res; }
function setDiv(){ var g=store.goal, pro=/pro/.test(g.div); if(g.g==='X'&&(!dbl()||pro)) g.g='M'; g.div=dbl()?(pro?'hyrox-pro-doubles':'hyrox-doubles'):(pro?'hyrox-pro':'hyrox-open'); var G=HX.groups&&HX.groups[g.div+'|'+g.g]; if(G&&!G.ags[g.ag]) g.ag='ALL'; g.set=true; }

/* ---------- 공유 그림 ---------- */
function drawPic(x,k){ var d=document.createElement('div'); d.innerHTML='<svg>'+PIC[k]+'</svg>'; [].forEach.call(d.firstChild.children,function(e){ x.beginPath(); if(e.tagName.toLowerCase()==='circle'){ x.arc(+e.getAttribute('cx'),+e.getAttribute('cy'),+e.getAttribute('r'),0,7); if(e.getAttribute('class')) x.fill(); else { x.lineWidth=4.6; x.stroke(); } } else { x.lineWidth=+e.getAttribute('stroke-width')||4.6; x.stroke(new Path2D(e.getAttribute('d'))); } }); }
function shareImg(){
  var G=gaps(), W=1080, H=1350, c=document.createElement('canvas'), x=c.getContext('2d'); c.width=W; c.height=H; var F=function(w,s){ x.font=w+' '+s+'px Pre,"Noto Sans KR",sans-serif'; };
  var on='#160A06', hot='#FF4419', F2=function(f,s){ x.font=s+'px '+f+',Pre,sans-serif'; };
  x.fillStyle=hot; x.fillRect(0,0,W,H); x.save(); x.globalAlpha=.13; x.fillStyle=on; for(var j=0;j<6;j++){ x.beginPath(); x.moveTo(560+j*120,0); x.lineTo(582+j*120,0); x.lineTo(582+j*120-600,H); x.lineTo(560+j*120-600,H); x.fill(); } x.restore();
  x.fillStyle=on; x.textBaseline='alphabetic'; F2('Fig',330); x.fillText(G.full,56,330); var w=x.measureText(''+G.full).width; F2('Fig',140); x.fillText('/9',70+w,330); var w2=70+w+x.measureText('/9').width+34; F('500',38); x.fillText('하이록스 준비, 최근 2주',w2,232); F2('Han',76); x.fillText(G.full===9?'전부 했어요':(9-G.full)+'개 남았어요',w2,324);
  var sk=Math.tan(7*Math.PI/180);
  KS.forEach(function(k,i){ var v=G.k[k], cw=284, ch=252, gx=16, col=i%3, r=Math.floor(i/3), a=96+col*(cw+gx), b=400+r*(ch+gx); x.save(); x.transform(1,0,-sk,1,sk*804,0);
    if(v.s===0){ x.setLineDash([18,13]); x.lineWidth=6; x.strokeStyle=on; x.strokeRect(a+3,b+3,cw-6,ch-6); } else { x.fillStyle='rgba(22,10,6,.11)'; x.fillRect(a,b,cw,ch); x.fillStyle='#fff'; x.fillRect(a,b,cw*v.p,ch); } x.restore();
    var ox=a+sk*(804-(b+ch/2)); x.save(); x.translate(ox+cw-128,b+20); x.scale(2.2,2.2); x.globalAlpha=v.s?1:.55; x.strokeStyle=x.fillStyle=on; x.lineCap=x.lineJoin='round'; drawPic(x,k); x.restore();
    x.fillStyle=on; F('800',35); var n=NM[k].split(' '), L=n.length>2?[n[0],n[1]+' '+n[2]]:[NM[k]], bx=ox+24-sk*(ch/2-40); L.forEach(function(t,q){ x.fillText(t,bx,b+ch-66-(L.length-1-q)*42); }); F(v.s?'500':'800',29); x.fillText(v.s?STN[v.s]:'빈 곳',bx,b+ch-24); });
  var d=raceDn(); F2('Fig',58); x.fillText(d!=null&&d>TODAY?'D-'+(d-TODAY):'',72,1290); F2('Han',54); x.textAlign='right'; x.fillText('채움',W-72,1290); return c;
}
SH.share=function(){ return hd('공유할 그림')+'<img class="prev" alt="최근 2주에 한 종목 그림" src="'+ui.img+'"><button class="btn" data-act="doshare">공유하기</button><p class="sub">이름이나 날짜 기록은 들어가지 않아요.</p>'; };
function dataFile(url,name){ var b=atob(url.split(',')[1]), a=new Uint8Array(b.length); for(var i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return new File([a],name,{type:'image/png'}); }
function down(blob,name){ var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); },4000); }
function pickFile(acc,multi,fn){ var i=document.createElement('input'); i.type='file'; i.accept=acc; i.multiple=multi; i.id='file'; var o=$('file'); if(o) o.remove(); i.onchange=function(){ if(i.files.length) fn(i.files); }; document.body.appendChild(i); i.click(); }

/* ---------- 누르기 ---------- */
var ACT={
  tab:function(t){ ui.tab=t.t; ui.first=t.t==='gap'; render(); window.scrollTo(0,0); },
  close:function(){ if(ui.sh==='set'){ grabProf(); setDiv(); save(); } sheet(null); render(); },
  set:function(){ sheet('set'); }, more:function(){ ui.more=true; render(); }, lib:function(){ ui.lib=!ui.lib; },
  st:function(t){ ui.k=t.k; sheet('st'); }, gear:function(t){ ui.gear=t.v==='1'; if(ui.gear){ var k=pick(gaps()).k, r=k&&REC[k].g; if(r&&store.goal.nogear.indexOf(r)>=0) return toast('설정에서 쓸 수 없는 기구로 표시했어요.'); } render(); },
  did:function(t){ var f={d:key(TODAY)}; put(newEv(f,'sc',NM[t.k]+' 20분',{fix:(function(o){ o[t.k]=2; return o; })({}),dur:20}),NM[t.k]+' 20분'); },
  setmach:function(t){ var e=store.events.filter(function(x){ return x.id===t.id; })[0]; e.card.mach=t.v; e.card.mok=true; delete e.card.machs; save(); render(); toast('고쳤어요.'); },
  cap:function(){ pickFile('image/*',true,readClass); }, runcap:function(){ pickFile('image/*',true,readRun); }, runhand:function(){ runForm(); }, hand:function(){ handForm(); }, lift:function(){ liftForm(); },
  gym:function(t){ var g=GYM.filter(function(x){ return x.id===t.id; })[0], e=store.events.filter(function(e){ return e.d===g.d&&e.card&&(e.card.cid===g.id||(e.card.parts&&e.card.cname===g.c)); })[0]; ui.del=false; openClass([g],0,e); },
  open:function(t){ ui.del=false; var e=store.events.filter(function(x){ return x.id===t.id; })[0]; if(!e){ ui.t=store.tests.filter(function(x){ return x.id===t.id; })[0]; return ui.t&&sheet('tview'); } var c=e.card||{}; if(c.parts&&c.parts.length) return openClass([{id:c.cid||'',d:e.d,c:c.cname||e.title||'HYROX',p:c.parts}],0,e); if(e.tag==='lsd'||e.tag==='interval') return runForm(e); if(c.ex&&c.ex.length) return liftForm(e); handForm(e); },
  pickc:function(t){ grab(); var f=ui.f, d=f.d; openClass(f.list,+t.i,null,f.note); ui.f.d=d; draw(); },
  mach:function(t){ grab(); var m=ui.f.machs, i=m.indexOf(t.v); if(i>=0) m.splice(i,1); else m.push(t.v); draw(); },
  team:function(t){ grab(); ui.f.team=t.v==='1'; draw(); }, lv:function(t,el){ grab(); ui.f.parts[+el.parentNode.dataset.j].lv=t.v; draw(); },
  fix:function(t,el){ grab(); tapSt(el.parentNode.dataset.k,+t.v); draw(); }, eff:function(t){ grab(); ui.f.eff=+t.v; draw(); },
  savecls:function(){ grab(); var f=ui.f, c=f.list[f.i], old=f.ev&&f.ev.card||{}, v=fVol(); if(v.need) return;
    var card=Object.assign({},old,{cid:c.id,cname:c.c,mach:f.machs[0]||old.mach||'row',team:f.team,fix:f.fix,parts:f.parts.map(function(p,i){ var o=old.parts&&old.parts[i]; return Object.assign({},o,{p:p.p,t:p.t,x:p.x,on:p.on,lv:p.lv,score:p.score,fmt:o&&o.fmt||partFmt(p),w:lvWeight(p,c.c)}); })}); card.mok=true; if(f.machs.length>1) card.machs=f.machs; else delete card.machs; volCard(card,f);
    var main=card.parts.slice().reverse().filter(function(p){ return p.score; })[0]; if(main) card.score=main.score; put(newEv(f,f.ev?f.ev.tag:'hyrox',clsName(c.c),card),clsName(c.c)); },
  savehand:function(){ grab(); var f=ui.f, any=KS.some(function(k){ return stOf(f.v,f,k); }); if(!any&&!f.ev) return toast('한 종목은 골라 주세요.'); put(newEv(f,f.ev?f.ev.tag:'sc',f.t||KS.filter(function(k){ return stOf(f.v,f,k); }).map(function(k){ return NM[k]; }).slice(0,2).join(', '),volCard(Object.assign({},f.ev&&f.ev.card,{fix:f.fix}),f)),f.t||'운동'); },
  saverun:function(){ grab(); var f=ui.f; if(!f.km) return toast('거리를 적어 주세요.'); var o=f.more||{}, c=Object.assign({},f.ev&&f.ev.card,{km:f.km,sec:f.sec||null,hr:f.hr||null,rpe:f.eff||8,dur:f.sec?Math.round(f.sec/60):null}); RUNF.forEach(function(k){ if(['km','sec','hr'].indexOf(k)<0&&o[k]!=null) c[k]=o[k]; }); put(newEv(f,f.eff?'lsd':'interval',f.km+'km 러닝',c),f.km+'km 러닝'); },
  savelift:function(){ grab(); var f=ui.f, ex=f.x.split('\n').map(function(l){ var m=l.trim().match(/^(\D+?)\s*(\d.*)$/); return m?{n:m[1].trim(),s:parseSets(m[2])}:null; }).filter(function(x){ return x&&x.s.length; }); if(!ex.length) return toast('예시처럼 운동 이름과 무게x횟수를 적어 주세요.'); put(newEv(f,'weight','근력 운동',Object.assign({},f.ev&&f.ev.card,{ex:ex})),'근력 운동'); },
  del:function(t){ if(!ui.del){ grab(); ui.del=true; return draw(); } ui.del=false; var b=snap(), e=store.events.filter(function(x){ return x.id===t.id; })[0], n=e?recName(e):'잰 기록'; store.gone.push(t.id); if(e&&e.card&&e.card.testId){ store.gone.push(e.card.testId); store.tests=store.tests.filter(function(x){ return x.id!==e.card.testId; }); } store.events=store.events.filter(function(x){ return x.id!==t.id; }); store.tests=store.tests.filter(function(x){ return x.id!==t.id; }); saved(b,n+' 지움'); sheet(null); render(); toast('지웠어요.'); },
  test:function(t){ ui.f={k:t.k||'5k'}; sheet('test'); },
  savetest:function(){ var k=$('t-k').value, s=parseT($('t-s').value), d=$('t-d').value||key(TODAY), m=testMeta(k); if(!s) return toast('시간을 적어 주세요.'); if(s<({'5k':720,'10k':1500,full:2400}[k]||30)||s>(k==='full'?18000:k==='10k'?7200:3600)) return toast('시간을 다시 확인해 주세요.'); var b=snap(); store.tests.push({id:newId(),k:k,d:d,s:s,raw:m.q?{mode:'std',qa:m.q,ta:s}:null}); var D=saved(b,(k==='full'?'대회 전체 기록':m.n)+' '+fmtT(s)); sheet(null); render(); toast(D?'예상 기록이 '+fmtT(Math.abs(D))+(D<0?' 빨라졌어요.':' 느려졌어요.'):'저장했어요. 예상은 그대로예요.'); },
  pct:function(t){ store.goal.pct=+t.v; save(); render(); },
  res:function(){ sheet('res'); }, saveres:function(){ var s=parseT($('r-s').value); if(!s||s<2400||s>18000) return toast('시간을 다시 확인해 주세요. 예: 1:28:40'); var b=snap(); store.goal.res={s:s,e:b.t,race:store.goal.race}; store.tests.push({id:newId(),k:'full',d:store.goal.race,s:s,mode:'race'}); saved(b,'대회 '+fmtT(s)); ui.tab='race'; sheet(null); render(); window.scrollTo(0,0); },
  ratio:function(t){ ui.ratio=+t.v; render(); }, start:function(){ tm={r:ui.ratio||.5,t0:null,sp:[]}; tmSave(); ui.del=false; sheet('timer'); }, timer:function(){ ui.del=false; sheet('timer'); },
  tgo:function(){ tm.t0=Date.now(); tmSave(); draw(); try{ navigator.wakeLock&&navigator.wakeLock.request('screen').catch(function(){}); }catch(e){} }, tnext:function(){ var n=Date.now(); if(ui.lastTap&&n-ui.lastTap<700) return; ui.lastTap=n; tm.sp.push(Math.round((n-tm.t0)/100)/10); tmSave(); draw(); }, tundo:function(){ tm.sp.pop(); tmSave(); draw(); },
  tdrop:function(){ if(tm.sp.length&&!ui.del){ ui.del=true; return draw(); } tm=null; tmSave(); sheet(null); render(); },
  tsave:function(){ var sp=tm.sp.map(function(x,i){ return Math.round(x)-Math.round(i?tm.sp[i-1]:0); }), b=snap(), tot=sp.reduce(function(a,b){ return a+b; },0); store.tests.push({id:newId(),k:tm.r===1?'full':'half',d:key(TODAY),s:tot,splits:sp,mode:tm.r===1?'full':'short',q:sp.map(function(_,i){ return [i,Math.round(SEGQ[i].q*tm.r*1000)/1000]; })}); tm=null; tmSave(); var D=saved(b,'모의 경기 '+fmtT(tot)); ui.tab='est'; sheet(null); render(); window.scrollTo(0,0); toast(D?'예상 기록이 '+fmtT(Math.abs(D))+(D<0?' 빨라졌어요.':' 느려졌어요.'):'저장했어요. 예상은 그대로예요.'); },
  'import':function(){ var had=store.ready, n=importOld(); ui.tab='gap'; ui.first=true; if(ui.sh) sheet(null); render(); window.scrollTo(0,0); toast(n?'기록 '+n+'개를 가져왔어요. 기존 앱은 그대로예요.':had?'새로 가져올 기록이 없어요.':'내 정보를 가져왔어요.'); },
  fresh:function(){ ui.fresh=true; render(); }, st1:function(){ ui.st=1; render(); window.scrollTo(0,0); }, st2:function(){ grabProf(); setDiv(); save(); ui.st=2; render(); window.scrollTo(0,0); },
  st3:function(t){ var v=$('p-5k').value.trim(), s=parseT(v); if(!t.skip&&v){ if(!s||s<720||s>3600) return toast('시간을 다시 확인해 주세요. 예: 27:30'); store.tests.push({id:newId(),k:'5k',d:key(TODAY),s:s,raw:{mode:'std',qa:5000,ta:s},guess:true}); } store.ready=true; save(); ui.tab='gap'; render(); window.scrollTo(0,0); },
  'p-type':function(t){ grabProf(); store.goal.type=t.v; setDiv(); re(); }, 'p-g':function(t){ grabProf(); store.goal.g=t.v; setDiv(); re(); }, 'p-lv':function(t){ grabProf(); store.goal.div=t.v==='pro'?'hyrox-pro':'hyrox-open'; setDiv(); re(); },
  pain:function(t){ tog('pain',t.v); }, nogear:function(t){ tog('nogear',t.v); },
  backup:function(){ down(new Blob([JSON.stringify(Object.assign({app:'chaeum'},store))],{type:'application/json'}),'채움_백업_'+key(TODAY)+'.json'); toast('백업 파일을 저장했어요.'); },
  restore:function(){ pickFile('.json,application/json',false,function(f){ var r=new FileReader(); r.onload=function(){ try{ var o=JSON.parse(r.result); if(o.app!=='chaeum'||!Array.isArray(o.events)) throw 0; delete o.app; var ids={}; o.events.concat(o.tests||[]).forEach(function(x){ ids[x.id]=1; }); var ex=store.events.filter(function(x){ return !ids[x.id]; }), et=store.tests.filter(function(x){ return !ids[x.id]; }); store=Object.assign({},store,o,{events:o.events.concat(ex),tests:(o.tests||[]).concat(et)}); store.goal=Object.assign({},NEW0,o.goal); store.ready=true; save(); if(ui.sh) sheet(null); ui.tab='gap'; render(); toast('백업을 불러왔어요. 지금 있던 기록도 남겨 뒀어요.'); }catch(e){ toast('채움 백업 파일이 아니에요.'); } }; r.readAsText(f[0]); }); },
  share:function(){ Promise.all(['40px Han','40px Fig','500 40px Pre','800 40px Pre'].map(function(f){ return document.fonts?document.fonts.load(f,'채움9'):0; })).catch(function(){}).then(function(){ ui.img=shareImg().toDataURL('image/png'); sheet('share'); }); },
  doshare:function(){ var f=dataFile(ui.img,'chaeum.png'); if(navigator.canShare&&navigator.canShare({files:[f]})) navigator.share({files:[f]}).catch(function(){}); else { down(f,'chaeum.png'); toast('그림을 저장했어요.'); } },
  install:function(){ if(ui.inst){ ui.inst.prompt(); ui.inst=null; } }
};
function re(){ save(); if(ui.sh) draw(); else render(); }
function tog(n,v){ grabProf(); var a=store.goal[n], i=a.indexOf(v); if(i>=0) a.splice(i,1); else a.push(v); re(); }
document.addEventListener('click',function(e){ if(e.target.id==='sheet'){ if(ui.sh==='timer') return; ACT.close(); return; } var b=e.target.closest('[data-act]'); if(!b||b.disabled) return; var f=ACT[b.dataset.act]; if(f) f(b.dataset,b); });
document.addEventListener('input',function(e){ if(e.target.dataset&&e.target.dataset.amt&&ui.f) typeAmt(e.target); });
document.addEventListener('focusin',function(e){ if(e.target.dataset&&e.target.dataset.amt) e.target.select(); });
document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&ui.sh) ACT.close(); });
window.addEventListener('popstate',function(){ if(ui.sh){ if(ui.sh==='set'){ grabProf(); setDiv(); save(); } sheet(null,true); render(); } });
window.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); ui.inst=e; if(!ui.sh) render(); });
window.addEventListener('appinstalled',function(){ ui.inst=null; ui.done=true; if(ui.sh) draw(); else render(); toast('설치했어요. 홈 화면의 채움 아이콘으로 열어 주세요.'); });
load(); render();
if('serviceWorker' in navigator&&location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(function(){});
