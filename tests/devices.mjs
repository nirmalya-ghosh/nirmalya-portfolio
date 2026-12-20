import assert from "node:assert/strict"
import ts from "typescript"
import fs from "node:fs"
import crypto from "node:crypto"
import vm from "node:vm"
// Execute the real token and registry logic against an in-memory cookie jar and fake PostgREST.
const jar=new Map(),registry=new Map()
const mocks={"node:crypto":crypto,"next/headers":{cookies:async()=>({get:k=>jar.get(k)})},"./default-data":{OWNER_EMAIL:"test@example.invalid"},"./security-store":{supabasePortfolioTable:()=>({url:"https://test.invalid/store",headers:{}})}}
async function fake(url,init){
 const q=new URL(url).searchParams,id=q.get("id")?.slice(3)
 if(init.method==="POST"){const row=JSON.parse(init.body);registry.set(row.id,row)}
 if(init.method==="DELETE")registry.delete(id)
 return Response.json(q.get("id")?.startsWith("like.")?[...registry.values()]:registry.has(id)?[registry.get(id)]:[])
}
function load(name){
 const js=ts.transpileModule(fs.readFileSync("src/lib/"+name+".ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText
 const exports={}
 vm.runInNewContext(js,{exports,require:key=>mocks[key],process:{env:{NODE_ENV:"production",VERCEL_ENV:"production",AUTH_SECRET:crypto.randomUUID()}},Buffer,URL,URLSearchParams,AbortSignal,fetch:fake,Date})
 return exports
}
const auth=mocks["./auth"]=load("auth"),devices=load("owner-device")
const ua="Windows Chrome/150"
const device=await devices.registerOwnerDevice({ua})
const cookie=devices.buildOwnerDeviceCookie(device.id)
assert.ok(cookie.httpOnly&&cookie.secure&&cookie.maxAge===365*86400)
jar.set(cookie.name,cookie)
jar.set(auth.SESSION_COOKIE_NAME,auth.ownerSessionCookie("pending_passkey_verify"))
assert.equal(await auth.getOwnerSession(),null)
jar.set(auth.SESSION_COOKIE_NAME,auth.ownerSessionCookie("verified"))
assert.ok(await auth.getOwnerSession())
jar.delete(auth.SESSION_COOKIE_NAME)
assert.ok(await devices.isOwnerDeviceExcluded())
assert.equal("ipSig" in device,false)
mocks["./owner-device"]=devices
mocks["./traffic"]=load("traffic")
const {eligibility}=load("eligibility")
const req=new Request(auth.ownerOrigin().origin,{headers:{"user-agent":ua,"x-vercel-forwarded-for":"192.0.2.1"}})
jar.set("ng_analytics",{value:"yes"})
assert.equal(await eligibility(req),"OWNER_DEVICE")
jar.delete(cookie.name)
assert.equal(await eligibility(req),"ELIGIBLE_VISITOR")
assert.equal(await eligibility(req,{stage:"verified"}),"OWNER_AUTHENTICATED")
jar.delete("ng_analytics")
assert.equal(await eligibility(req),"CONSENT_REQUIRED")
jar.set(cookie.name,cookie)
assert.ok(await devices.isOwnerDeviceExcluded())
await devices.revokeOwnerDevice(device.id)
assert.equal(await devices.isOwnerDeviceExcluded(),false)
console.log("PASS verified vs pending, logout, 365-day cookie, shared network, consent, revocation")
