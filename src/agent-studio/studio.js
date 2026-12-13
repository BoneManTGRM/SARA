let busy=false, epoch=0;
const roles=['orchestrator','research','architect','engineer','verifier','reliability'];
const totalTests=v=>new Set(v.files.flatMap(f=>f.tests)).size;
// The two independently collected artifacts share a playback interval.
// Preserve receipt order inside it. No invented hops for idle roles.
function timeline(v){
  const result=[];
  let verified=0,repair=0;
  const label={
    request:'Pinned both revisions',
    'changes.json':'Compared '+count(v.files.length,'file'),
    'tests.json':'Mapped '+count(totalTests(v),'suggested test'),
    candidate:'Built the review brief',
    'local review':'Delivered for owner review'
  };
  for(const {agent,artifact} of v.handoffs){
    const id=roles.indexOf(agent);
    const parallel=artifact==='changes.json'||artifact==='tests.json';
    let detail=label[artifact];
    if(artifact==='report.json'){
      detail=v.metrics.reused&&!verified++?'Rechecked the saved brief':'Passed '+count(v.checks.length,'report check');
    }
    if(artifact==='checkpoint')detail='Repaired checkpoint · '+(++repair)+' of '+v.metrics.repairs;
    if(id<0||!detail)throw Error('Unrecognized handoff');
    const event={id,detail,artifact,parallel};
    if(parallel&&result.at(-1)?.[0].parallel)result.at(-1).push(event);
    else result.push([event]);
  }
  return result;
}
function renderReceipt(v){
  for(const key of ['stats','gates','review','stamp','index','tally','total'])$(key).replaceChildren();
  $('stats').hidden=!v;
  if(!v){
    add($('events'),'p','st-wait',busy?'Checking the run…':'Handoffs appear after owner verification.');
    return;
  }
  const metrics=[
    ['file','Files',v.files.length],['tests','Tests suggested',totalTests(v)],
    ['shield','Checks passed',v.checks.length+'/'+v.checks.length],['clock','Run time',v.metrics.elapsedMs+' ms']
  ];
  for(const [symbol,label,value] of metrics){
    const metric=add($('stats'),'div','st-metric');
    icon(add(metric,'i'),symbol);
    add(metric,'b',null,value);add(metric,'span',null,label);
  }
  $('stamp').textContent=v.recordedAt?'Recorded '+v.recordedAt.slice(0,10)+' · '+v.recordedAt.slice(11,19)+' UTC':'Recorded run';
  $('tally').textContent=v.checks.length+' passed';
  for(const c of v.checks){
    const entry=add($('gates'),'div','st-gate');
    icon(add(entry,'i'),'check');
    add(entry,'span',null,gateNames[c.id]);add(entry,'b',null,c.status);
  }
  $('total').textContent=v.manualReview.length;
  add($('review'),'p',null,v.manualReview.length?'No matching tests in this plan. Open a file to inspect its review area.':'All changed files have a suggested test. Execution is separate.');
  for(const path of v.manualReview){
    const button=add($('review'),'button','st-manual');
    icon(add(button,'i'),'file');
    add(button,'span',null,path);
    icon(add(button,'i'),'next');
    button.onclick=()=>openReviewFile(path);
  }
}

// Verify the same canonical report digest locally before drawing any private
// data. No external scripts, analytics or job-start requests are used.
async function matchesReport(v){
  const canonical=value=>Array.isArray(value)?value.map(canonical):
    value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
  const hashOf=async value=>{
    const bytes=new TextEncoder().encode(JSON.stringify(canonical(value)));
    const hash=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
  };
  const {snapshotDigest,...receipt}=v;
  if(await hashOf(receipt)!==snapshotDigest)return false;
  const report={input:{objective:'change-review',base:v.base,head:v.head},inputVersion:v.inputVersion,
    files:v.files,manualReview:v.manualReview,disposition:v.disposition};
  return await hashOf(report)===v.digest;
}
const authenticated=()=>document.body.dataset.owner==='connected';
function route(){
  const hash=location.hash;
  const page=hash==='#report'&&view?'report':!hash||hash==='#studio'||hash==='#report'?'studio':'workspace';
  document.body.dataset.page=page;
  $('report').hidden=page!=='report';
  if(page!=='studio'){closeInspector();expand(false);}
  for(const [id,target] of [['home','studio'],['work','workspace'],['reports','report']]){
    if(page===target)$(id).setAttribute('aria-current','page');else $(id).removeAttribute('aria-current');
  }
  if(page!=='workspace')window.scrollTo(0,0);
  schedule();
  if(page==='studio')requestAnimationFrame(paint);
}
window.addEventListener('hashchange',route);
function update(v,error=false){
  loadPlayback(v,v?timeline(v):[]);
  renderReceipt(v);
  $('mode').textContent=v?'Replay':error?'Offline':busy?'Loading':'Locked';
  $('mode').classList.toggle('ok',!!v);
  $('title').textContent=v?'Change review':'Agent studio';
  $('revision').textContent=v?'SARA   /   '+v.base.slice(0,7)+'  →  '+v.head.slice(0,7)
    :error?'Review unavailable. Retry to reconnect.':busy?'Checking the review receipt…':'Connect to view your team’s latest review.';
  $('open').firstElementChild.textContent=v?'View report':error?'Retry':busy?'Loading…':'Unlock studio';
  $('open').disabled=busy;
  $('login').lastElementChild.textContent=authenticated()?'Disconnect':'Owner access';
  icon($('login').firstElementChild,authenticated()?'shield':'lock');
  $('log').hidden=$('foot').hidden=!v;
  $('report').replaceChildren();
  if(v)report(v);
  play(v&&!reduced.matches);route();paint();
}
async function sync(){
  const token=++epoch;
  busy=authenticated();
  update(null);
  if(!busy)return;
  try{
    const res=await fetch('/api/second-brain/change-review',{
      headers:{Authorization:'Bearer '+(sessionStorage.getItem('sara-owner-token')||'')},cache:'no-store',signal:AbortSignal.timeout(12000)
    });
    if(!res.ok)throw Error();
    const data=await res.json();
    if(token!==epoch||!authenticated())return;
    if(data.status!=='PASS'||data.disposition!=='OWNER_REVIEW_ONLY'||!await matchesReport(data))throw Error();
    if(token!==epoch||!authenticated())return;
    busy=false;update(data);
  }catch{
    if(token===epoch){busy=false;update(null,true);}
  }
}
const access=()=>document.getElementById('connect').click();
$('login').onclick=access;
$('open').onclick=()=>{if(view)location.hash='report';else if(authenticated())sync();else access();};
$('reports').onclick=event=>{if(!view){event.preventDefault();if(!busy)$('open').click();}};
new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-owner']});
sync();
