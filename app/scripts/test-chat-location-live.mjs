import assert from "node:assert/strict";
import fs from "node:fs";
import {load} from "./load-test-module.mjs";
const {matchesMainRequest}=await load("meal-request");
const base="http://127.0.0.1:5173";
async function call(action,body){
 const r=await fetch(base+"/api/"+action,{method:body===undefined?"GET":"POST",headers:{"Content-Type":"application/json",Cookie:"__sites_local_auth=1",Origin:base},body:body===undefined?undefined:JSON.stringify(body)});
 const data=await r.json();assert.equal(r.status,200,JSON.stringify(data));return data;
}
const original=(await call("bootstrap")).profile;
const results=[];
try{
 await call("profile",{...original,consent:true,diet:"vegetarian",meals:undefined,dislikes:"",calories:800,protein:25});
 for(const [message,kind] of [["I'm on science hill and I want meat","meat"],["I want fish near Science Hill","fish"]]){
  const r=await call("chat",{message,meal:"dinner",hall:"schwarzman-center",location:null,history:[],exclude:[]});
  assert.equal(r.location?.label,"Science Hill · Yale Science Building");
  assert(r.plate,"Expected a plate: "+r.reply);assert(matchesMainRequest(r.plate.items[0].food,kind));
  assert.equal((await call("bootstrap")).profile.diet,"vegetarian");
  results.push({message,location:r.location.label,hall:r.plate.hall,main:r.plate.items[0].food.name,fallback:!!r.fallback,reply:r.reply});
 }
 const conflict=await call("chat",{message:"I want meat and vegan food",meal:"dinner",hall:"any",history:[],exclude:[]});
 assert.equal(conflict.plate,null);assert(conflict.reply.includes("would you like"));
}finally{await call("profile",original);}
fs.writeFileSync("outputs/chat-location-reliability.json",JSON.stringify(results,null,2));
console.log(JSON.stringify(results,null,2));
