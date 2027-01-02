// AI Analyst: floating discussion button + chat panel, every page, mobile and
// desktop, light/dark themes. Plain DOM injection — no framework, no bundler,
// matching the pattern every other *-ui.js extension in this file uses.
// Public-dashboard scope only: this talks to /api/ai-analyst/chat, which has
// no access to private BARATAYUDA/OUR15 state. If that endpoint is not wired
// into the active server build (the alternative Worker build does not expose
// it), the panel reports that plainly instead of silently failing.
(function(){
if(document.getElementById('aiAnalystButton'))return;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STORAGE_KEY='fpl-iphoenk-ai-analyst-history';

const button=document.createElement('button');
button.type='button';button.id='aiAnalystButton';button.className='ai-analyst-fab';
button.setAttribute('aria-label','Open AI Analyst discussion');button.setAttribute('aria-expanded','false');
button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 1 3.5 6.6L4 20l1.1-3.3A8 8 0 0 1 4 12z"/><circle cx="9" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1" fill="currentColor" stroke="none"/></svg><span class="ai-analyst-fab-label">Diskusi AI</span>';
document.body.append(button);

const panel=document.createElement('div');
panel.id='aiAnalystPanel';panel.className='ai-analyst-panel';panel.setAttribute('role','dialog');
panel.setAttribute('aria-label','AI Analyst discussion');panel.hidden=true;
panel.innerHTML=
 '<div class="ai-analyst-head">'+
  '<strong>AI Analyst</strong>'+
  '<div class="ai-analyst-head-actions">'+
   '<button type="button" id="aiAnalystClear" title="Clear conversation">Clear</button>'+
   '<button type="button" id="aiAnalystClose" aria-label="Close">&times;</button>'+
  '</div>'+
 '</div>'+
 '<div class="ai-analyst-context" id="aiAnalystContext"></div>'+
 '<div class="ai-analyst-disclaimer">Public advisory discussion. Not Canonical V12 unless a result explicitly says so. No account changes are ever made here.</div>'+
 '<div class="ai-analyst-starters" id="aiAnalystStarters" aria-label="Suggested discussions"></div>'+
 '<div class="ai-analyst-messages" id="aiAnalystMessages" role="log" aria-live="polite"></div>'+
 '<form class="ai-analyst-input-row" id="aiAnalystForm">'+
  '<input type="text" id="aiAnalystInput" placeholder="Ask about a player, your squad, captaincy…" autocomplete="off" maxlength="600">'+
  '<button type="submit" id="aiAnalystSend">Send</button>'+
 '</form>';
document.body.append(panel);

let history=[];
try{const saved=JSON.parse(sessionStorage.getItem(STORAGE_KEY)||'[]');if(Array.isArray(saved))history=saved;}catch{}

function persist(){try{sessionStorage.setItem(STORAGE_KEY,JSON.stringify(history.slice(-40)));}catch{}}

function activeContext(){
 const active=typeof state==='object'&&state?state:{};
 const entry=active.entry?.id||null;
 const gw=active.next?.id||active.gw||null;
 const view=active.view||'dashboard';
 return {entry,gw,view};
}
function contextPrompt(text){
 const {entry,gw}=activeContext();
 return text+(entry?' Use public FPL Entry ID '+entry+'.':' This is a public discussion without an Entry ID.')+(gw?' Keep the analysis aligned to GW'+gw+'.':'');
}
function renderContext(){
 const {entry,gw,view}=activeContext();
 const context=document.getElementById('aiAnalystContext');
 if(context)context.innerHTML='<span>'+(gw?'GW '+esc(gw):'GW context loading')+'</span><span>'+(entry?'Entry '+esc(entry):'Public mode')+'</span><span>'+esc(view.replace(/[-_]/g,' '))+'</span>';
 const starters=document.getElementById('aiAnalystStarters');
 if(starters)starters.innerHTML=[
  ['Review my team','Review my squad for the next deadline. Separate official facts, model projections, and assumptions, then give the top three actions.'],
  ['Compare players','Help me compare two players. Ask which players if they are not already clear from the conversation.'],
  ['Captaincy','Assess captain and vice-captain options using fixtures, minutes risk, and evidence.'],
  ['Mini-league','Analyse my mini-league position and the most useful differential strategy.']
 ].map(([label,prompt])=>'<button type="button" data-ai-prompt="'+esc(prompt)+'">'+esc(label)+'</button>').join('');
}

function toolResultTable(tool,output){
 if(!output||output.ok===false)return '<div class="ai-analyst-tool-note">'+esc(tool)+': '+esc(output?.reason||'unavailable')+'</div>';
 if(Array.isArray(output.players)){
  const rows=output.players.filter(p=>p&&p.name).map(p=>'<tr><td>'+esc(p.name)+'</td><td>'+esc(p.team||'—')+'</td><td>'+esc(p.position||'—')+'</td><td>'+(p.price??'—')+'</td><td>'+(p.ep_next??'—')+'</td></tr>').join('');
  if(rows)return '<div class="ai-analyst-tool-table-wrap"><table class="ai-analyst-tool-table"><thead><tr><th>Player</th><th>Team</th><th>Pos</th><th>£</th><th>ep_next</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
 }
 if(Array.isArray(output.standings)){
  const rows=output.standings.slice(0,10).map(r=>'<tr><td>'+r.rank+'</td><td>'+esc(r.name)+'</td><td>'+r.total+'</td></tr>').join('');
  return '<div class="ai-analyst-tool-table-wrap"><table class="ai-analyst-tool-table"><thead><tr><th>#</th><th>Team</th><th>Total</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
 }
 if(output.decision||output.hold){
  const d=output.decision||output;
  return '<div class="ai-analyst-tool-note">Model mode: '+esc(d.source?.model_mode||d.model_mode||'—')+' · Status: '+esc(d.status||'ready')+'</div>';
 }
 return '';
}

function render(){
 const box=document.getElementById('aiAnalystMessages');
 box.innerHTML=history.map(m=>{
  if(m.role==='user')return '<div class="ai-analyst-msg ai-analyst-msg-user">'+esc(m.content)+'</div>';
  const tools=(m.toolResults||[]).map(t=>toolResultTable(t.tool,t.output)).join('');
  return '<div class="ai-analyst-msg ai-analyst-msg-assistant">'+(m.content?esc(m.content).replace(/\n/g,'<br>'):'<em>…</em>')+tools+'</div>';
 }).join('');
 box.scrollTop=box.scrollHeight;
}

async function send(text){
 history.push({role:'user',content:text});
 const assistantMsg={role:'assistant',content:'',toolResults:[]};
 history.push(assistantMsg);
 render();persist();
 const sendBtn=document.getElementById('aiAnalystSend');sendBtn.disabled=true;
 try{
  const response=await fetch('/api/ai-analyst/chat',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({messages:history.slice(0,-1).slice(-20).map(m=>({role:m.role,content:m.content}))})});
  if(!response.ok){
   const body=await response.json().catch(()=>({}));
   assistantMsg.content=body.error||'AI Analyst is unavailable right now ('+response.status+').';
   render();persist();return;
  }
  if(!response.body){assistantMsg.content='Streaming is not supported by this connection.';render();persist();return;}
  const reader=response.body.getReader(),decoder=new TextDecoder();
  let buffer='';
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   buffer+=decoder.decode(value,{stream:true});
   const lines=buffer.split('\n');buffer=lines.pop();
   for(const line of lines){
    if(!line.trim())continue;
    let part;try{part=JSON.parse(line);}catch{continue;}
    if(part.type==='text'){assistantMsg.content+=part.text;render();}
    else if(part.type==='tool-result'){assistantMsg.toolResults.push({tool:part.tool,output:part.output});render();}
    else if(part.type==='tool-error'){assistantMsg.toolResults.push({tool:part.tool,output:{ok:false,reason:part.error}});render();}
    else if(part.type==='error'){assistantMsg.content+=(assistantMsg.content?'\n':'')+'Error: '+part.error;render();}
   }
  }
  persist();
 }catch(error){
  assistantMsg.content='Connection to AI Analyst failed: '+(error?.message||error);
  render();persist();
 }finally{
  sendBtn.disabled=false;
 }
}

function syncViewport(){
 const viewport=window.visualViewport;
 document.documentElement.style.setProperty('--ai-panel-height',(viewport?.height||window.innerHeight)+'px');
}
function open(){panel.hidden=false;button.setAttribute('aria-expanded','true');document.body.classList.add('ai-analyst-open');syncViewport();renderContext();render();document.getElementById('aiAnalystInput')?.focus();}
function close(){panel.hidden=true;button.setAttribute('aria-expanded','false');document.body.classList.remove('ai-analyst-open');}

button.addEventListener('click',()=>{panel.hidden?open():close();});
document.getElementById('aiAnalystClose').addEventListener('click',close);
document.getElementById('aiAnalystClear').addEventListener('click',()=>{history=[];render();persist();});
document.getElementById('aiAnalystStarters').addEventListener('click',e=>{
 const starter=e.target.closest?.('[data-ai-prompt]');if(!starter)return;
 send(contextPrompt(starter.dataset.aiPrompt));
});
document.getElementById('aiAnalystForm').addEventListener('submit',e=>{
 e.preventDefault();
 const input=document.getElementById('aiAnalystInput');
 const text=input.value.trim();if(!text)return;
 input.value='';send(text);
});
document.addEventListener('open-ai-analyst',open);
window.visualViewport?.addEventListener('resize',()=>{if(!panel.hidden)syncViewport();});
window.visualViewport?.addEventListener('scroll',()=>{if(!panel.hidden)syncViewport();});
render();
})();
