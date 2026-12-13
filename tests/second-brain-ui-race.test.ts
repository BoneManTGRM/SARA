import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Script,createContext} from 'node:vm';
import {setImmediate} from 'node:timers/promises';
import {secondBrainWorkspace} from '../src/second-brain-ui.ts';
import {projectView,noteInput,evidenceId} from '../src/second-brain.ts';
import {reportInput} from '../src/project-report.ts';

// Execute the actual authored workspace script. Only the DOM and transport are
// stand-ins; delayed replies exercise the real scope/authentication guards.
function workspace(){
 const nodes=new Map<string,any>();
 const node=(id:string):any=>{
  if(!nodes.has(id)){let text='';const children:any[]=[];const handlers=new Map<string,Function>();nodes.set(id,{value:id==='brain-project'?'nico':'',dataset:{},children,handlers,disabled:true,
   get textContent(){return text+children.map(x=>x.textContent??'').join('');},set textContent(v:string){text=v;children.length=0;},
   replaceChildren(...items:any[]){text='';children.splice(0,children.length,...items);},append(...items:any[]){children.push(...items);},
   addEventListener(name:string,fn:Function){handlers.set(name,fn);},focus(){}});}return nodes.get(id);
 };
 let observe=()=>{};let created=0;
 const pending:{path:string;payload?:string;resolve:(r:Response)=>void}[]=[];
 const downloads:Blob[]=[],copies:string[]=[];
 const body={dataset:{owner:''}};
 const script=secondBrainWorkspace('<html><head></head><body><main></main></body></html>').match(/<script>([\s\S]*)<\/script>/)![1];
 const context=createContext({document:{body,getElementById:node,querySelectorAll:()=>[],createElement:()=>node('created-'+created++)},
  Option:class {constructor(public textContent:string,public value:string){}},MutationObserver:class{constructor(fn:()=>void){observe=fn;}observe(){}},
  sessionStorage:{getItem:()=> 'synthetic-owner'},fetch:(path:string,init:RequestInit)=>new Promise<Response>(resolve=>pending.push({path,payload:init.body as string|undefined,resolve})),
  navigator:{clipboard:{writeText:async(text:string)=>{copies.push(text);}}},
  Blob,URL:{createObjectURL:(blob:Blob)=>{downloads.push(blob);return 'memory://test';}},encodeURIComponent,Map,JSON,Date,setTimeout});
 new Script(script).runInContext(context);
 assert.equal(pending.length,0,'Locked page makes no private requests');
 return {body,node,nodes,observe,pending,downloads,copies};
}
test('late brief/status replies cannot repopulate a changed project or logged-out workspace',async()=>{
 const {body,node,observe,pending}=workspace();
 const now=new Date('2026-09-26T12:00:00Z');const input=noteInput({project:'nico',kind:'decision',text:'PRIVATE OLD PROJECT'},now.toISOString());
 const privateView=projectView([{...input,id:evidenceId(input)}],'nico','What was decided?',now),empty=projectView([],'sara','',now);
 const reply=(requests:typeof pending,view:unknown,status=200)=>{for(const request of requests)request.resolve(new Response(JSON.stringify(request.path.includes('/brief?')?view:{providerMode:'synthetic disabled',obligations:['synthetic obligation'],recentImports:[]}),{status:request.path.includes('/status')?status:200}));};
 body.dataset.owner='connected';observe();assert.equal(pending.length,2);const old=pending.splice(0);
 node('brain-project').value='sara';const switching=node('brain-project').handlers.get('change')();const current=pending.splice(0);
 reply(current,empty);await switching;assert.match(node('brain-obligations').textContent,/synthetic obligation/);
 reply(old,privateView);await setImmediate();assert.ok(!node('brain-answer').textContent.includes('PRIVATE'));assert.ok(!node('brain-handoff').value.includes('PRIVATE'));
 const refreshing=node('brain-search').handlers.get('submit')();const afterLogout=pending.splice(0);body.dataset.owner='';observe();reply(afterLogout,privateView);await refreshing;
 for(const id of ['brain-answer','brain-obligations','brain-tracking'])assert.equal(node(id).textContent,'');assert.equal(node('brain-handoff').value,'');assert.equal(node('brain-fields').disabled,true);
 // A failed runtime read must be visible without suppressing usable evidence.
 body.dataset.owner='connected';observe();reply(pending.splice(0),empty,503);await setImmediate();assert.match(node('brain-obligations').textContent,/refresh failed/);assert.match(node('brain-mode').textContent,/unavailable/);assert.match(node('brain-handoff').value,/SARA \/ SARA/);
 // The bounty panel uses the same actual-script scope and logout boundary.
 node('brain-project').value='sara';const loading=node('brain-bounty-load').handlers.get('click')();const bountyReply=pending.splice(0);
 body.dataset.owner='';observe();for(const request of bountyReply)request.resolve(Response.json({notice:'PRIVATE BOUNTY',asOf:now.toISOString(),candidates:[],totalCurrent:0,history:[]}));await loading;
 assert.equal(node('brain-bounties').textContent,'');assert.equal(node('brain-bounty-brief').value,'');assert.equal(node('brain-bounty-copy').disabled,true);
 // A delayed report save must not clear or repopulate a different authenticated project.
 body.dataset.owner='connected';observe();reply(pending.splice(0),empty);await setImmediate();
 node('brain-report-title').value='PRIVATE REPORT';node('brain-report-source').value='https://example.com/private';node('brain-report-text').value='PRIVATE EXCERPT';
 const capture=node('brain-report-capture').handlers.get('submit')();const saveReply=pending.splice(0);assert.equal(saveReply.length,1);
 node('brain-project').value='nico';const switched=node('brain-project').handlers.get('change')();reply(pending.splice(0),projectView([],'nico','',now));await switched;
 node('brain-report-title').value='NEW PROJECT DRAFT';for(const request of saveReply)request.resolve(Response.json({id:'old-private-record'}));await capture;
 assert.equal(node('brain-report-title').value,'NEW PROJECT DRAFT');assert.equal(node('brain-repair-brief').value,'');assert.equal(pending.length,0);
 body.dataset.owner='';observe();assert.equal(node('brain-report-title').value,'');assert.equal(node('brain-repair-export').disabled,true);

});

const now = new Date('2026-09-20T00:00:00Z');
function report(fields: Record<string, unknown>) {
 const value = reportInput(fields, now.toISOString());
 return { ...value, id: evidenceId(value) };
}

async function correction() {
 const ui = workspace();
 const { node, nodes, body, observe, pending } = ui;
 const original = report({ project: 'sara', title: 'Initial', text: 'Old claim',
  source: 'https://example.com', observedAt: '2026-09-10T00:00:00Z' });
 const view = projectView([original], 'sara', '', now);
 body.dataset.owner = 'connected';
 node('brain-project').value = 'sara';
 observe();
 for (const req of pending.splice(0)) req.resolve(Response.json(req.path.includes('/brief?') ? view : {}));
 await setImmediate();
 const button = [...nodes.values()].find(el => el.textContent === 'Prepare repair brief' && el.handlers.has('click'));
 assert.ok(button);
 const select = button.handlers.get('click');
 select();
 assert.equal(node('brain-repair-brief').value, view.reportWork.items[0]!.brief);
 assert.equal(node('brain-repair-export').disabled, false);
 assert.equal(node('brain-repair-copy').disabled, false);
 node('brain-report-title').value = 'Correction';
 node('brain-report-text').value = 'Updated claim';
 node('brain-report-source').value = 'https://example.com';
 node('brain-report-observedAt').value = '2026-09-11T00:00:00Z';
 node('brain-report-related').value = original.id;
 node('brain-report-relation').value = 'supersedes';
 return { ...ui, original, select, submit: node('brain-report-capture').handlers.get('submit') };
}

test('a saved correction followed by a failed brief refresh cannot expose the superseded repair brief', async () => {
 const { node, nodes, pending, original, submit, select, downloads, copies } = await correction();
 const saving = submit();
 assert.deepEqual(pending.map(r => r.path), ['/api/second-brain/reports']);
 const post = pending.shift()!;
 const saved = report(JSON.parse(post.payload!));
 const current = projectView([original, saved], 'sara', '', now);
 assert.deepEqual(current.reportWork.items.map(item => item.id), [saved.id]);
 assert.ok(current.history.some(item => item.id === original.id && item.superseded));
 post.resolve(Response.json(saved, {status: 201}));
 await setImmediate();
 assert.ok(pending.some(req => req.path.startsWith('/api/second-brain/brief?project=sara')));
 for (const req of pending.splice(0)) req.resolve(Response.json({}, {status: req.path.includes('/brief?') ? 500 : 200}));
 await saving;
 // A retained button listener and late clicks must not restore or export old text.
 select();
 assert.equal(node('brain-repair-brief').value, '');
 assert.equal(node('brain-repair-export').disabled, true);
 assert.equal(node('brain-repair-copy').disabled, true);
 await node('brain-repair-copy').handlers.get('click')();
 node('brain-repair-export').handlers.get('click')();
 assert.equal(downloads.length, 0);
 assert.equal(copies.length, 0);
 // Reconcile by reading the project again, without re-submitting the correction.
 const retry = node('brain-search').handlers.get('submit')();
 assert.ok(pending.some(req => req.path.includes('/brief?')));
 for (const req of pending.splice(0)) {
  assert.equal(req.payload, undefined);
  req.resolve(Response.json(req.path.includes('/brief?') ? current : {}));
 }
 await retry;
 const latest = [...nodes.values()].filter(el => el.textContent === 'Prepare repair brief' && el.handlers.has('click')).at(-1);
 assert.ok(latest);
 latest.handlers.get('click')();
 assert.equal(node('brain-repair-brief').value, current.reportWork.items[0]!.brief);
 assert.equal(node('brain-repair-export').disabled, false);
 assert.equal(node('brain-repair-copy').disabled, false);
});

test('repeated taps send only one in-flight report request and allow retry after failure', async () => {
 const { node, pending, submit } = await correction();
 const first = submit(), repeated = submit();
 assert.deepEqual(pending.map(r => r.path), ['/api/second-brain/reports']);
 const post = pending.shift()!;
 post.resolve(Response.json({}, {status: 500}));
 await Promise.all([first, repeated]);
 assert.equal(pending.length, 0);
 assert.equal(node('brain-report-text').value, 'Updated claim');
 const retry = submit();
 assert.deepEqual(pending.map(r => r.path), ['/api/second-brain/reports']);
 const retryPost = pending.shift()!;
 assert.equal(retryPost.payload, post.payload);
 retryPost.resolve(Response.json({}, {status: 500}));
 await retry;
});
