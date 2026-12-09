import assert from 'node:assert/strict';
import {load} from './load-test-module.mjs';
const {hasYaleAccess}=await load('access');
for(const email of ['student@yale.edu','STAFF@YALE.EDU','first.last@yale.edu']) assert(hasYaleAccess(email));
for(const email of ['', 'staff@gmail.com','staff@yale.edu.evil.com','staff@notyale.edu','staff@som.yale.edu','@yale.edu','x@@yale.edu','staff@yale.edu ']) assert(!hasYaleAccess(email),email);
console.log('Passed exact Yale domain checks, including lookalikes and missing identities.');
if(process.argv.includes('--worker')) {
 for(const email of [null,'staff@gmail.com','staff@yale.edu.evil.com','STAFF@YALE.EDU']) {
  for(const method of ['GET','POST']) {
   const r=await fetch('http://127.0.0.1:8787/api/'+(method==='GET'?'bootstrap':'plates'),{method,headers:{'Content-Type':'application/json','Origin':'http://127.0.0.1:8787',...(email?{'oai-authenticated-user-id':'qa-access-readonly','oai-authenticated-user-email':email}:{})},...(method==='POST'?{body:JSON.stringify({meal:'dinner',hall:'any',location:null})}:{})});
   assert.equal(r.status,email===null?401:email==='STAFF@YALE.EDU'?200:403,`${method} ${email}`);
  }
 }
 const r=await fetch('http://127.0.0.1:8787/',{headers:{'oai-authenticated-user-id':'qa-denied','oai-authenticated-user-email':'other@example.com'}});
 assert((await r.text()).includes('Sign out and switch accounts'));
 console.log('Passed built-Worker GET/POST authorization and wrong-account page.');
}
