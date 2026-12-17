"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {contracts,undoQuotationKpiChanges}=require("./quotation-kpi-group-native-contract.cjs");
const root=path.resolve(__dirname,"../../..");
const read=f=>fs.readFileSync(path.join(root,f),"utf8").replace(/\r\n/g,"\n");
const hash=s=>crypto.createHash("sha256").update(s).digest("hex");
const base="apps/nex-legacy/src/layouts/quotazioni/";
test("only reviewed KPI edits are excluded from historical presentation contracts",()=>{
 for(const [f,c] of Object.entries(contracts)){
   const s=read(f);
   assert.equal(hash(s),c.afterSha256);
   assert.equal(hash(undoQuotationKpiChanges(f,s)),c.beforeSha256);
   assert.equal(hash(undoQuotationKpiChanges(f,s.replace(/\n/g,"\r\n"))),c.beforeSha256);
   assert.notEqual(hash(undoQuotationKpiChanges(f,s+"\n// unrelated drift")),c.beforeSha256);
 }
});
test("KPI modes and ranking UI use current PEX and remount on changed group",()=>{
 const page=read(base+"pages/index.tsx"),stats=read(base+"components/StatsPanel.tsx"),top=read(base+"components/statisticsCards/PannelloTopOperator.tsx");
 assert.match(page,/const kpiMode = isAdminDevLifecycle \? "ADMIN" : isCommercialRole \? "AGENT" : isBuyerMode \? "BUYER" : null/);
 assert.match(page,/visibilityMode === "OPERATIONAL" && kpiMode && userDetails\?\.authz\?\.activeGroupId/);
 assert.match(page,/key=\{JSON.stringify\(\[actorId, userDetails.authz.activeGroupId, kpiMode, userDetails.authz.version, userDetails.authz.caps\]\)\}/);
 assert.match(stats,/if \(mode === "BUYER"\) return "agent";/);
 assert.match(stats,/if \(mode === "AGENT"\) return "buyer";/);
 assert.match(stats,/canSwitch=\{mode === "ADMIN"\}/);
 assert.match(stats,/showAgent=\{resolvedTopOperatorView === "agent"\}/);
 assert.match(top,/\{canSwitch && \(/);
 for(const s of [stats,top]){
   assert.doesNotMatch(s,/\.ruolo\b|multiRuolo|CheckRole/);
   assert.doesNotMatch(s,/(?:bg|text|border|ring|from|via|to)-(?:slate|gray|neutral|red|amber|yellow|orange|emerald|sky|blue|white|black)(?:-\d+)?\b/);
 }
});
