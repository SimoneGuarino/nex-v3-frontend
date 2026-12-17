"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {file,undoDelegationChanges}=require("./quotation-delegations-group-native-contract.cjs");
const src=fs.readFileSync(path.resolve(__dirname,"../../..",file),"utf8").replace(/\r\n/g,"\n");
const hash=s=>crypto.createHash("sha256").update(s).digest("hex");
test("delegate UI uses Orders candidates only and remounts on identity or group changes",()=>{
 assert.match(src,/const effectiveCandidates = candidates;/);
 assert.doesNotMatch(src,/globalData|canonicalBuyerCandidates|useGeneralDataContext/);
 assert.match(src,/key=\{JSON.stringify\(\[details._id, details.authz.tenant, details.authz.activeGroupId, props.allowedPrincipalTypes\]\)\}/);
 assert.match(src,/if \(controller.signal.aborted\) return;/);
 assert.match(src,/!props.allowedPrincipalTypes\?\.length\) return null/);
});
test("only reviewed functional changes are reversed for historical UI fingerprint",()=>{
 assert.equal(hash(src),"82e6e0cacd0bf79bd33b0cb524dd7fa8ce48b60186d2b4533c22b7a95c0827a2");
 assert.equal(hash(undoDelegationChanges(file,src)),"a6766fb15ee719acc6ab7800d92eef71c781198b9a3dc6e7211a6912e17599ae");
 assert.notEqual(hash(undoDelegationChanges(file,src+"\n// drift")),"a6766fb15ee719acc6ab7800d92eef71c781198b9a3dc6e7211a6912e17599ae");
});
