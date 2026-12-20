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
 vm.runInNewContext(js,{exports,require:key=>mocks[key],process:{env:{NODE_ENV:"production",AUTH_SECRET:crypto.randomUUID()}},Buffer,URL,URLSearchParams,AbortSignal,fetch:fake,Date})
 return exports
}
const auth=mocks["./auth"]=load("auth"),devices=load("owner-device")
const ua="Windows Chrome/150"
const device=await devices.registerOwnerDevice({ua,ip:"192.0.2.1"})
const cookie=devices.buildOwnerDeviceCookie(device.id)
assert.ok(cookie.httpOnly&&cookie.secure&&cookie.maxAge===365*86400)
jar.set(cookie.name,cookie)
jar.set(auth.SESSION_COOKIE_NAME,auth.ownerSessionCookie("pending_passkey_verify"))
assert.equal(await auth.getOwnerSession(),null)
jar.set(auth.SESSION_COOKIE_NAME,auth.ownerSessionCookie("verified"))
assert.ok(await auth.getOwnerSession())
jar.delete(auth.SESSION_COOKIE_NAME)
assert.ok(await devices.isOwnerDeviceExcluded())
assert.equal(await devices.checkLikelyOwner("192.0.2.1","Android","Chrome"),false)
assert.equal(await devices.checkLikelyOwner("192.0.2.1","Windows","Chrome"),true)
assert.equal(await devices.checkLikelyOwner("192.0.2.2","Windows","Chrome"),false)
assert.ok(await devices.isOwnerDeviceExcluded())
await devices.revokeOwnerDevice(device.id)
assert.equal(await devices.isOwnerDeviceExcluded(),false)
console.log("PASS verified vs pending, logout, 365-day cookie, shared network, network change, revocation")
