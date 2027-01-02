/* Adds a Content-Security-Policy to the built page. Only the scripts we built may run: each inline script is
   allowed by its hash, so text injected from FPL, news or a league name cannot execute.
   frame-ancestors only works as a response header, so it lives in vercel.json. */
import {createHash} from 'node:crypto';
export function withCsp(source){
 // Browsers turn CRLF into LF before hashing, so the built page must already use LF.
 const html=source.replace(/\r\n?/g,'\n');
 const hashes=[...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m=>"'sha256-"+createHash('sha256').update(m[1]).digest('base64')+"'");
 if(!hashes.length)throw new Error('No inline script found for the content policy');
 const policy=["default-src 'self'","script-src "+hashes.join(' '),"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com","font-src https://fonts.gstatic.com","img-src 'self' data: https://resources.premierleague.com https://static.sky.it","connect-src 'self'","object-src 'none'","base-uri 'none'","form-action 'self'"].join('; ');
 const mark='<meta charset="utf-8">';
 if(html.split(mark).length!==2)throw new Error('Charset tag not found once');
 return html.replace(mark,()=>mark+'<meta http-equiv="Content-Security-Policy" content="'+policy+'">');
}
