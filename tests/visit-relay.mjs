import assert from 'node:assert/strict'
import {relayVisit,position} from '../src/lib/visit-relay.ts'
const calls=[]
globalThis.fetch=async(url,init)=>{
  calls.push(JSON.parse(init.body))
  return new Response('RELAY_OK')
}
const e={visitor:'private-browser',session:'private-session',event:'uuid',ip:'sensitive',browser:'Firefox',timestamp:Date.now(),clicks:['Resume'],kind:'start'}
await relayVisit(e,e.session,false)
assert.equal(calls.length,0)
Object.assign(process.env,{VERCEL_ENV:'production',VISIT_RELAY_KEY:'fake',VISIT_RELAY_ID:'z'.repeat(50)})
await relayVisit(e,e.session,false)
await relayVisit(e,e.session,true)
assert.equal(calls.length,2)
assert.notEqual(calls[0].id,calls[1].id)
assert.match(calls[0].id,/^[a-f0-9]{12}$/)
assert.doesNotMatch(JSON.stringify(calls),/sensitive|private-|uuid/)
assert.equal(position([100,90,20]),undefined)
assert.equal(position([20,90,-3]),undefined)
assert.deepEqual(position([20,90,20.4]),[20,90,21])
console.log('PASS transport isolation, pseudonyms, owner split, position bounds')