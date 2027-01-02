import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {withCsp} from '../scripts/csp.mjs';
import api from '../api/index.js';
test('the page policy allows only the scripts we built',()=>{
 const page=withCsp('<meta charset="utf-8"><script>a$&b</script><script type="module">c</script>');
 const script=page.match(/script-src ([^;]*)/)[1];
 for(const body of ['a$&b','c'])assert.ok(script.includes(createHash('sha256').update(body).digest('base64')));
 assert.doesNotMatch(script,/unsafe|https?:|\*/);
 assert.match(page,/object-src 'none'; base-uri 'none'/);
});
test('Windows line endings do not change the script hash the browser computes',()=>{
 assert.equal(withCsp('<meta charset="utf-8"><script>a\r\nb</script>'),withCsp('<meta charset="utf-8"><script>a\nb</script>'));
});
test('the site cannot be framed and sends the basic security headers',()=>{
 const headers=Object.fromEntries(JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url))).headers[0].headers.map(h=>[h.key,h.value]));
 assert.equal(headers['Content-Security-Policy'],"frame-ancestors 'none'");
 assert.equal(headers['X-Content-Type-Options'],'nosniff');
 assert.ok(headers['Referrer-Policy']&&headers['Permissions-Policy']);
});
test('no built script relies on inline event attributes, which the policy blocks',()=>{
 for(const file of ['ui.html','ui.js','advanced.js','advanced-planning.js','advanced-league.js','decision-first.js','dashboard-layout.js'])
  assert.doesNotMatch(readFileSync(new URL('../'+file,import.meta.url),'utf8'),/<[a-z][^<>]*\son[a-z]+=["']/,file);
});
test('API errors are generic and every answer has nosniff',async()=>{
 const unknown=await api.fetch(new Request('https://x.test/api/nope'));
 assert.equal(unknown.status,404);assert.equal(unknown.headers.get('x-content-type-options'),'nosniff');
 const log=console.error;console.error=()=>{};
 try{
  const broken=await api.fetch({url:'https://x.test/api/decision',get method(){throw new Error('secret detail');},headers:new Headers()});
  assert.equal(broken.status,500);assert.doesNotMatch(await broken.text(),/secret detail/);
 }finally{console.error=log;}
});
