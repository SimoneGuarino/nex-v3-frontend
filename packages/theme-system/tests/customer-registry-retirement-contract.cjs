// Exact successor delta for historical registry fingerprint checks.
const assert=require("node:assert/strict");
function undoCustomerRegistryRetirement(source){
 const a='const CustomersSituation = lazyDefault(() => import("layouts/clienti"));\n';
 const b='    { key: "gruppi_mailUp", component: GruppiMailUpClienti },\n';
 assert.doesNotMatch(source,/AnagraficaClienti|anagraficaClienti/);
 assert.equal(source.split(a).length,2);assert.equal(source.split(b).length,2);
 return source.replace(a,"const AnagraficaClienti = lazyNamed(() => import(\"layouts/marketing/anagrafica/index\"), \"AnagraficaClienti\");\n"+a).replace(b,b+"    { key: \"anagraficaClienti\", component: AnagraficaClienti },\n");
}
module.exports={undoCustomerRegistryRetirement};
