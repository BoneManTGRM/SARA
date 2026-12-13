// Only the owner build includes the report inspector.
function inspectAgent(i,phase,source){
  if(!view||!authenticated())return;
  showInspector(i,phase,source,describeEvidence);
}

function describeEvidence({i,event,list,note,item}){
  const link=(f,test)=>{
    const el=add(list,'button','st-evidence-file');
    icon(add(el,'i'),test?'tests':'file');
    const text=add(el,'span');
    add(text,'code',null,test||f.path);
    add(text,'small',null,test?'For '+f.path:f.area);
    icon(add(el,'i'),'next');
    el.onclick=()=>openReviewFile(f.path);
  };
  if(!event){
    note(i===5?'The review needed no checkpoint repairs.':
      'The team rechecked a saved report. This step was skipped.');
    item('Recorded handoffs','0');
    item('Report',view.metrics.reused?'Rechecked':'Verified');
  }else if(i===0){
    const delivered=event.artifact==='local review';
    note(delivered?'The brief is ready for your decision. No changes were published.':
      'The team compared these two SARA commits in Git.');
    item('Base',view.base.slice(0,12));
    item('Head',view.head.slice(0,12));
    item('Run time',view.metrics.elapsedMs+' ms');
    item('External actions',String(view.metrics.externalActions));
    if(delivered)for(const path of view.manualReview)link(view.files.find(f=>f.path===path));
  }else if(i===1){
    note('Select a changed file to see its review area and suggested tests.');
    for(const f of view.files)link(f);
  }else if(i===2){
    note('Open a suggestion to see the corresponding file. Test execution is separate.');
    for(const f of view.files)for(const test of f.tests)link(f,test);
    if(!totalTests(view))item('Files for manual review',String(view.manualReview.length));
  }else if(i===3){
    note('Pico combined the file comparison and test plan into one brief.');
    item('Changed files',String(view.files.length));
    item('Suggested tests',String(totalTests(view)));
    item('Manual review',String(view.manualReview.length));
    for(const path of view.manualReview)link(view.files.find(f=>f.path===path));
  }else if(i===4){
    note('These checks validate the review brief. They do not establish release readiness.');
    for(const gate of view.checks)item(gateNames[gate.id],gate.status);
    const seal=add(list,'div','st-i-seal');
    add(seal,'small',null,'Report SHA-256');
    add(seal,'code',null,view.digest);
  }else{
    note('Stored evidence failed a check. The runner recovered and verified the final report.');
    item('Repair rounds',String(view.metrics.repairs));
    item('Report checks passed',String(view.checks.length));
    item('External actions',String(view.metrics.externalActions));
  }
}
