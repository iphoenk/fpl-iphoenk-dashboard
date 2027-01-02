import {test,expect} from '@playwright/test';
import {openOverview} from './harness.mjs';
const VIEWS=['market','fixtures','labs','transfers','news','playercompare','watchlist'];
for(const width of [360,393,430])test('filter controls stay on screen and keep a usable width at '+width+'px',async({page})=>{
 await openOverview(page,{width,height:852});
 for(const view of VIEWS){
  await page.goto('/#'+view);
  await expect(page.locator('#view-'+view+' .toolbar label:visible').first()).toBeVisible();
  const bad=await page.locator('#view-'+view+' .toolbar>label:visible').evaluateAll(list=>{
   const boxes=list.map(e=>({name:e.textContent.trim().slice(0,24),b:e.getBoundingClientRect(),spill:e.scrollWidth-e.clientWidth}));
   const hit=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
   return boxes.filter((x,i)=>x.b.right>innerWidth||x.b.left<0||x.b.width<100||x.spill>1||boxes.some((y,j)=>j!==i&&y.b.top!==undefined&&hit(x.b,y.b))).map(x=>x.name+' w'+Math.round(x.b.width)+' spill'+x.spill);
  });
  expect(bad,view).toEqual([]);
  if(process.env.SHOT&&width===393){await page.locator('#view-'+view+' .toolbar').first().evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-140));await page.screenshot({path:process.env.SHOT+view+'.png'});}
 }
});
