/* Runs the real decision service over the frozen FPL captures, so the page is
   tested against the true API contract instead of a hand-written payload. */
import {readFileSync} from 'node:fs';
import {createPublicDecisionService} from '../../multiuser-decision-server.mjs';
import {ENTRY_ID} from './harness.mjs';
const read=name=>JSON.parse(readFileSync(new URL('./fixtures/'+name,import.meta.url),'utf8'));
const NOW=Date.parse('2026-10-25T06:00:00Z');
export async function planResponse({stale=false,picksPatch=null,freeHit=false}={}){
 const bootstrap=read('bootstrap-static.json'),picks=read('picks.json'),histories=read('league-9477-history.json');
 picksPatch?.(picks);
 const gw=bootstrap.events.find(e=>e.is_next).id;
 // Synthetic three-week projections: official ep_next with a fixed, id-based wobble.
 const players=bootstrap.elements.map(p=>({id:p.id,t:p.team,p:p.element_type,
  xpm:[0,1,2,3,4].map(i=>Math.max(0,Math.round(Number(p.ep_next||0)*(1+((p.id+i*3)%5-2)*0.06)*100)/100)),nx:{pstart:p.status==='a'?0.9:0.5}}));
 const meta={authority:'model',next_gw:gw,horizon:8,built_at:new Date(NOW-(stale?9:1)*3600000).toISOString(),sources:[{source:'FPL official API',status:'ok'}]};
 const fetcher=async url=>{
  const path=new URL(url).pathname;
  if(path.endsWith('/bootstrap-static/'))return Response.json(bootstrap);
  if(path.endsWith('/picks/')){
   // Free Hit: the published team is another manager's, the week before holds the real squad.
   const event=Number(path.match(/event\/(\d+)/)[1]),published=bootstrap.events.filter(e=>Date.parse(e.deadline_time)<=NOW).at(-1).id;
   if(freeHit&&event===published)return Response.json({...Object.values(read('league-9477-picks.json')).find(p=>p.picks.some(x=>!picks.picks.some(y=>y.element===x.element))),active_chip:'freehit'});
   return Response.json(picks);
  }
  if(path.endsWith('/history/'))return Response.json(histories[ENTRY_ID]||Object.values(histories)[0]);
  if(path.endsWith('/entry/'+ENTRY_ID+'/'))return Response.json(read('entry.json'));
  if(path.endsWith('/meta.json'))return Response.json(meta);
  if(path.endsWith('/players.json'))return Response.json(players);
  return new Response('{}',{status:404});
 };
 return createPublicDecisionService({fetcher,clock:()=>NOW,canonicalBaseUrl:null}).get(ENTRY_ID,3);
}
