// The local builder inserts six small integers, in verified receipt order.
// No report, credentials, identifiers or owner adapter are used by this player.
const steps=[
  [0,'Pinned two revisions','Sage fixed the starting and ending points in Git so everyone reviewed the same changes.','Next','Nova + Atlas'],
  [1,'Compared changed files','Nova compared the file list against both revisions. Atlas worked on the test list at the same time.','Sent to Pico','File inventory'],
  [2,'Mapped suggested tests','Atlas looked for existing tests relevant to each change. Running those tests is a separate job.','Sent to Pico','Test plan'],
  [3,'Built the review brief','Pico combined the file inventory and the suggested tests, flagging any changes that still needed a human look.','Sent to Iris','Review brief'],
  [4,'Verified the report','Iris checked the review against the original revisions. These checks cover the report and do not certify the code for release.'],
  [0,'Delivered the review','Sage received the checked brief for the owner. This replay ends before any release decision.','Result','Ready for review']
];
function inspectAgent(index,phase,source){
  showInspector(index,phase,source,({event,note,item})=>{
    if(!event){
      note('Bolt handles recovery when a saved step fails verification. This run needed no repairs.');
      item('Role','Reliability');
      item('Recorded handoffs','0');
      return;
    }
    const [,,,key,value]=steps[event.step];
    note(steps[event.step][2]);
    if(key)item(key,value);
    else for(const name of Object.values(gateNames))item(name,'PASS');
    if(event.parallel)item('Parallel with',index===1?'Atlas':'Nova');
  });
}
const order=/* sequence */[];
const handoffs=order.map(step=>{
  const [id,detail]=steps[step];
  return {step,id,detail,artifact:step===0?'request':'handoff',parallel:step===1||step===2};
});
const phases=[];
for(const event of handoffs){
  if(event.parallel&&phases.at(-1)?.[0].parallel)phases.at(-1).push(event);
  else phases.push([event]);
}
loadPlayback({handoffs},phases);
icon(add($('stamp'),'i'),'shield');
add($('stamp'),'span',null,'4/4 report checks passed');
document.getElementById('tour').onclick=()=>seek(0,0,crew[0].row);
// The downloaded HTML has no site root. Only link back when hosted.
if(location.protocol==='https:'||location.protocol==='http:'){
  const home=document.querySelector('.return-home');
  home.setAttribute('href','/');
  home.hidden=false;
}
play(!reduced.matches);
$('room').hidden=false;
try {
  paint();
  $('replay-fallback').hidden=true;
} catch (error) {
  play(false);
  $('room').hidden=true;
  throw error;
}
