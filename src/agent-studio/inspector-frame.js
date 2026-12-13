// The inspector is a read-only projection of the selected receipt entry.
// Keep the source button so keyboard navigation can return to the exact row.
let inspectSource=null;
function closeInspector(restore=false){
  if(!inspectSource)return;
  const source=inspectSource;
  inspectSource=null;
  $('inspector').hidden=true;
  $('inspector').replaceChildren();
  $('timeline').hidden=false;
  for(const a of crew)a.row.classList.remove('inspected');
  if(restore&&source.isConnected)source.focus();
}

function showInspector(i,phase,source,describe){
  if($('stage').classList.contains('wide'))expand(false);
  inspectSource=source;
  const region=$('inspector'), person=crew[i];
  const entries=groups.flat();
  const event=groups[phase]?.find(entry=>entry.id===i);
  const index=entries.indexOf(event);
  $('timeline').hidden=true;
  region.hidden=false;
  region.replaceChildren();
  region.style.setProperty('--accent',person.tint);
  crew.forEach((a,j)=>a.row.classList.toggle('inspected',i===j));

  const head=add(region,'div','st-i-head');
  const thumb=add(head,'canvas');
  thumb.width=thumb.height=64;
  avatar(thumb,i);
  const name=add(head,'div');
  add(name,'h2',null,person.name);
  add(name,'small',null,person.role);
  const dismiss=add(head,'button');
  dismiss.id='st-close';
  dismiss.setAttribute('aria-label','Back to handoffs');
  icon(add(dismiss,'i'),'close');
  dismiss.onclick=()=>closeInspector(true);

  const content=add(region,'div','st-i-content');
  const lead=add(content,'div','st-i-lead');
  add(lead,'strong',null,event?.detail??'Standby');
  const note=text=>add(lead,'p',null,text);
  const list=add(content,'div','st-i-list');
  const item=(key,value)=>{
    const row=add(list,'div','st-i-item');
    add(row,'span',null,key);
    add(row,'b',null,value);
  };
  describe({i,event,list,note,item});
  const foot=add(region,'div','st-i-controls');
  function jump(offset){
    const order=(index+offset+entries.length)%entries.length;
    const next=entries[order];
    const button=add(foot,'button');
    button.setAttribute('aria-label',(offset===1?'Next':'Previous')+' handoff, '+crew[next.id].name);
    icon(add(button,'i'),offset===1?'arrow':'back');
    button.onclick=()=>seek(groups.findIndex(g=>g.includes(next)),next.id,next.row);
  }
  if(event)jump(-1);
  const all=add(foot,'button','st-i-all',event?'Handoff '+(index+1)+' of '+entries.length:'All handoffs');
  all.onclick=()=>closeInspector(true);
  if(event)jump(1);
  dismiss.focus({preventScroll:true});
  region.scrollIntoView({block:'nearest',behavior:'instant'});
}
