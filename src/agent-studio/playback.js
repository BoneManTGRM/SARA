// Shared playback only. The owner and site adapters provide separate data and inspectors.
const $ = name => document.getElementById('st-'+name);
const paths = {
  prevStep:'M5 5v14M19 5L8 12l11 7z',nextStep:'M19 5v14M5 5l11 7-11 7z',
  close:'M6 6l12 12M18 6L6 18',
  network:'M12 2l9 5v10l-9 5-9-5V7z M12 12l9-5 M12 12L3 7 M12 12v10',
  file:'M5 2h9l5 5v15H5z M14 2v6h5',
  tests:'M8 2h8 M10 2v7L4 19q-1 3 2 3h12q3 0 2-3L14 9V2 M8 14h8',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
  flag:'M5 22V3h14l-3 5 3 5H5',standby:'M5 12h14',
  deck:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  report:'M6 2h8l5 5v15H5V2z M14 2v6h5 M9 12h6 M9 16h6',
  stack:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
  shield:'M12 2l9 4v5c0 6-5 9-9 11-4-2-9-5-9-11V6z M8 12l3 3 5-6',
  arrow:'M4 12h16 M14 6l6 6-6 6',back:'M20 12H4 M10 6l-6 6 6 6',
  expand:'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5',
  shrink:'M9 4v5H4 M15 4v5h5 M4 15h5v5 M15 20v-5h5',
  play:'M7 4l13 8-13 8z',pause:'M6 5h3v14H6z M15 5h3v14h-3z',
  loop:'M3 11V8a3 3 0 0 1 3-3h13l-3-3 M19 5l-3 3 M21 13v3a3 3 0 0 1-3 3H5l3 3 M5 19l3-3',
  pulse:'M2 12h4l4-9 4 18 4-9h4',next:'M9 6l6 6-6 6',
  check:'M4 12l5 5L20 6',levels:'M4 10v4 M9 5v14 M14 7v10 M19 10v4'
};
function icon(el,id){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',paths[id]);path.setAttribute('stroke','currentColor');
  path.setAttribute('fill',['play','pause'].includes(id)?'currentColor':'none');
  path.setAttribute('stroke-linejoin','round');path.setAttribute('stroke-linecap','round');
  path.setAttribute('stroke-width',id==='levels'?'3':'1.8');
  svg.append(path);el.replaceChildren(svg);
}
function add(parent,type,cls,text){
  const e=document.createElement(type);
  if(cls)e.className=cls;
  if(text!==undefined)e.textContent=text;
  parent.append(e);return e;
}
function button(id,key,title){
  const el=$(id);icon(el.firstElementChild,key);el.title=title;el.setAttribute('aria-label',title);
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const network=createNetwork($('map'));
const gateNames={binding:'Input identity',inventory:'File inventory',plan:'Regression plan',delivery:'Final report'};
const clock=t=>'0:'+String(Math.floor(t)).padStart(2,'0');
let view=null, playing=false, looping=true, speed=1, at=0, lastStage=-2;
let groups=[],unused=[],focus=-1,mode='network';
document.querySelectorAll('#studio [data-icon]').forEach(el=>icon(el,el.dataset.icon));
function count(n,word){return n+' '+word+(n===1?'':'s');}
function phaseAt(time){return Math.min(groups.length-1,Math.floor(time*groups.length/36));}
function seek(phase,i,source){
  if(!view)return;
  play(false);
  focus=i;
  if(phase!==-1)at=(phase+.45)*36/groups.length;
  lastStage=-2;paint();
  inspectAgent(i,phase,source);
}
crew.forEach((a,i)=>{
  const tag=add($('labels'),'button','st-tag',a.name);
  const row=add($('agents'),'button','st-person');
  for(const e of [tag,row]){
    e.style.setProperty('--accent',a.tint);
    e.disabled=true;e.onclick=()=>seek(groups.findIndex(g=>g.some(ev=>ev.id===i)),i,e);
    e.setAttribute('aria-label','Inspect '+a.name+', '+a.role);
  }
  const face=add(row,'canvas');face.width=face.height=64;
  avatar(face,i);
  const copy=add(row,'span','st-copy');
  add(copy,'strong',null,a.name);add(copy,'small',null,a.role);
  const dot=add(row,'i','st-dot');
  Object.assign(a,{tag,row,dot});
});

function renderHandoffs(){
  for(const [n,group] of groups.entries()){
    const chapter=add($('chapters'),'span');
    // One color per role, two stripes for concurrent collection.
    for(const ev of group){
      add(chapter,'i').style.backgroundColor=crew[ev.id].tint;
      const person=crew[ev.id];
      const row=add($('events'),'button','st-event');
      row.style.setProperty('--accent',person.tint);
      const dot=add(row,'span','st-node');
      const line=add(row,'span','st-event-copy');
      const title=add(line,'strong',null,person.name);
      if(ev.parallel)add(title,'small',null,'Parallel');
      add(line,'span',null,ev.detail);
      add(row,'time',null,clock(n*36/groups.length));
      row.onclick=()=>seek(n,ev.id,row);
      ev.row=row;ev.dot=dot;
    }
  }
}

function loadPlayback(v,events){
  closeInspector();
  view=v;groups=events;lastStage=-2;at=0;focus=-1;
  const present=new Set(groups.flat().map(e=>e.id));
  unused=v?crew.map((_,i)=>i).filter(i=>!present.has(i)):[];
  crew.forEach(a=>{a.row.disabled=a.tag.disabled=!v;});
  $('transport').hidden=!v;
  $('events').replaceChildren();
  $('chapters').replaceChildren();
  if(v)renderHandoffs();
}

function paint(){
  const step=phaseAt(at);
  const group=groups[step]||[];
  const idle=unused.includes(focus);
  const active=idle?[]:group.map(e=>e.id);
  const current=active.includes(focus)?focus:active[0]??-1;
  if(lastStage!==step){
    const done=new Set(groups.slice(0,step).flat().map(e=>e.id));
    crew.forEach((a,i)=>{
      const selected=active.includes(i)||(idle&&i===focus);
      for(const el of [a.row,a.tag]){
        el.classList.toggle('active',selected);
        el.classList.toggle('standby',unused.includes(i));
        el.setAttribute('aria-pressed',String(selected));
      }
      a.row.classList.toggle('done',done.has(i)&&!selected);
      icon(a.dot,unused.includes(i)?'standby':selected?'levels':done.has(i)?'check':'next');
    });
    groups.forEach((entries,n)=>entries.forEach(ev=>{
      ev.row.classList.toggle('active',step===n&&!idle);
      ev.row.classList.toggle('done',n<step);
      ev.row.setAttribute('aria-pressed',String(step===n&&!idle));
      ev.dot.replaceChildren();
      if(n<step)icon(ev.dot,'check');
    }));
    Array.from($('chapters').children).forEach((chapter,n)=>{
      chapter.classList.toggle('elapsed',n<step);
      chapter.classList.toggle('current',n===step&&!idle);
    });
    $('action').hidden=!view;
    $('index').textContent=view?view.handoffs.length+' events':'';
    if(view){
      const agent=crew[idle?focus:current];
      $('action').style.setProperty('--accent',agent.tint);
      const message=idle?agent.name+' · Standby. No handoff in this run.':
        group.length===2?'Nova + Atlas · Parallel review':
        agent.name+' · '+group[0].detail;
      $('action').querySelector('span').textContent=message;
    }else $('action').querySelector('span').textContent='';
    lastStage=step;
  }
  if($('now').textContent!==clock(at)){
    $('now').textContent=clock(at);
    $('time').setAttribute('aria-valuetext',clock(at)+' of 0:36');
  }
  $('time').value=Math.round(at*100)/10;
  const still=reduced.matches&&!playing;
  const motionTime=still?0:at;
  const progress=Math.min(1,at/36*groups.length-step);
  if(mode==='network')network(motionTime,active,unused,group[0]?.artifact!=='request',progress,still);
  else scene(motionTime,current,progress,still,active);
}
function setView(next){
  $('stage').classList.remove('entering');
  mode=next;$('stage').dataset.view=mode;
  for(const id of ['network','deck'])$(id).setAttribute('aria-pressed',String(mode===id));
  paint();
}
for(const id of ['network','deck'])$(id).onclick=()=>setView(id);
$('sara').onclick=()=>{
  setView('deck');
  if(!reduced.matches)$('stage').classList.add('entering');
  $('network').focus({preventScroll:true});
};
// Either the embedded image or the owner's local asset can fail before
// this script starts, or after the visitor has already switched to Deck.
const deckImage=$('stage').querySelector('img');
function deckUnavailable(){
  if(mode==='deck')setView('network');
  if(document.activeElement===$('deck')||document.activeElement===$('sara'))$('network').focus();
  for(const control of [$('deck'),$('sara')]){
    control.disabled=true;
    control.hidden=true;
  }
  $('deck-error').hidden=false;
}
deckImage.addEventListener('error',deckUnavailable,{once:true});
if(deckImage.complete&&!deckImage.naturalWidth)deckUnavailable();
function play(on){
  playing=on&&!!view;
  if(playing){closeInspector();focus=-1;lastStage=-2;}
  schedule();
  button('play',playing?'pause':'play',playing?'Pause':'Play replay');
}
// Drop the animation callback entirely during inspection, reduced-motion
// pauses, hidden tabs and other routes. Resume without counting hidden time.
let tick=0,queued=0;
function schedule(){
  if(queued)cancelAnimationFrame(queued);
  queued=0;
  if(playing&&!document.hidden&&document.body.dataset.page==='studio'){
    tick=performance.now();
    queued=requestAnimationFrame(frame);
  }
}
document.addEventListener('visibilitychange',schedule);
function frame(now){
  queued=0;
  if(!playing||document.hidden||document.body.dataset.page!=='studio')return;
  if(now-tick>=32){
    at+=Math.min(.15,(now-tick)/1000)*speed;
    if(at>=36){if(looping)at%=36;else{at=36;play(false);}}
    paint();tick=now;
  }
  if(playing)queued=requestAnimationFrame(frame);
}
$('action').onclick=()=>{
  const phase=phaseAt(at);
  const group=groups[phase];
  if(!group)return;
  // Opening an in-progress step keeps the playhead exactly where the user tapped.
  play(false);
  const id=unused.includes(focus)||group.some(ev=>ev.id===focus)?focus:group[0].id;
  inspectAgent(id,unused.includes(id)?-1:phase,$('action'));
};
$('play').onclick=()=>{if(at>=36)at=0;play(!playing);paint();};
$('loop').onclick=()=>{looping=!looping;$('loop').setAttribute('aria-pressed',String(looping));};
$('speed').onclick=()=>{speed=speed===1?1.5:speed===1.5?2:speed===2 ? 0.5 : 1;$('speed').textContent=speed+'×';};
function scrub(time){
  closeInspector();
  if(focus!==-1)lastStage=-2;
  focus=-1;at=time;paint();
}
function skip(delta){
  const n=groups.length;
  if(!n)return;
  const target=phaseAt(at)+delta;
  if(!looping&&(target<0||target>=n)){
    if(target>=n)play(false);
    scrub(target<0?0:36);
    return;
  }
  scrub(((target+n)%n+.05)*36/n);
}
$('prev').onclick=()=>skip(-1);
$('next').onclick=()=>skip(1);
$('time').oninput=()=>scrub(Number($('time').value)/10);
reduced.onchange=()=>{if(reduced.matches)play(false);paint();};
function expand(show){
  const stage=$('stage');
  if(stage.classList.contains('wide')===show)return;
  if(show)closeInspector();
  stage.classList.toggle('wide',show);
  if(show){
    stage.setAttribute('role','dialog');
    stage.setAttribute('aria-label','Expanded playback');
    stage.setAttribute('aria-modal','true');
  }else{
    for(const attr of ['role','aria-label','aria-modal'])stage.removeAttribute(attr);
  }
  button('wide',show?'shrink':'expand',show?'Exit expanded view':'Expand room');
  document.body.style.overflow=show?'hidden':'';
  $('wide').focus({preventScroll:true});
}
$('wide').onclick=()=>expand(!$('stage').classList.contains('wide'));
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){if(inspectSource)closeInspector(true);else expand(false);return;}
  const stage=$('stage');
  if(event.key!=='Tab'||!stage.classList.contains('wide'))return;
  // Transport controls are absent from the tab order while signed out.
  const controls=Array.from(stage.querySelectorAll('button:enabled,input:enabled'))
    .filter(el=>el.tabIndex>=0&&el.getClientRects().length);
  const first=controls[0],last=controls.at(-1);
  if(first&&(!controls.includes(document.activeElement)||document.activeElement===(event.shiftKey?first:last))){
    event.preventDefault();
    (event.shiftKey?last:first).focus();
  }
});
new ResizeObserver(()=>requestAnimationFrame(paint)).observe($('stage'));
