import fs from 'node:fs';
const contents=fs.readFileSync('.env.local','utf8');
const match=contents.match(/^\s*(?:OPENROUTER_API_KEY|OPENAI_API_KEY)\s*=\s*(.*?)\s*$/m);
const key=(match?.[1]||'').replace(/^['"]|['"]$/g,'').trim();
if(!key.startsWith('sk-or-')){console.log(JSON.stringify({status:'not_openrouter_key'}));process.exit(1);}
const headers={Authorization:`Bearer ${key}`,'Content-Type':'application/json'};
try {
 const r=await fetch('https://openrouter.ai/api/v1/key',{headers,signal:AbortSignal.timeout(30000)});
 const j=await r.json();
 if(!r.ok){console.log(JSON.stringify({status:'key_check_failed',http_status:r.status}));process.exit(1);}
 console.log(JSON.stringify({status:'key_valid',limit:j.data.limit,used:j.data.usage,remaining:j.data.limit_remaining,expires_at:j.data.expires_at}));
 const catalog=await fetch('https://openrouter.ai/api/v1/models',{signal:AbortSignal.timeout(30000)}).then(r=>r.json());
 const model=catalog.data?.find(m=>m.id==='openai/gpt-6-luna');
 console.log(JSON.stringify({model_available:!!model,pricing:model?.pricing}));
 if(!model)process.exit(1);
 const c=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers,body:JSON.stringify({model:'openai/gpt-6-luna',messages:[{role:'user',content:'Write a haiku about building a helpful dining app.'}],max_tokens:100,reasoning:{enabled:false}}),signal:AbortSignal.timeout(60000)});
 const answer=await c.json();
 if(!c.ok){console.log(JSON.stringify({status:'model_request_failed',http_status:c.status,code:answer.error?.code}));process.exit(1);}
 console.log(JSON.stringify({status:'model_verified',model:answer.model,text:answer.choices?.[0]?.message?.content,usage:answer.usage}));
}catch(e){console.log(JSON.stringify({status:'network_error',code:e.cause?.code||e.name}));process.exitCode=1;}
