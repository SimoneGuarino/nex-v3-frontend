"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { stripTypeScriptTypes } = require("node:module");
const root = path.resolve(__dirname, "../../../apps/nex-legacy/src/layouts");
const read = f => fs.readFileSync(path.join(root,f),"utf8").replace(/\r\n/g,"\n");
const src = read("compare/filter/composeFilters.ts")
    .replace(/^import .*;$/gm,"").replace(/^export default .*;$/gm,"").replace(/^export /gm,"");
const { ComposeFilters, ReadCompareURLFilters } = new Function(
    stripTypeScriptTypes(src,{mode:"transform"})+"\nreturn { ComposeFilters, ReadCompareURLFilters };")();
const widget = read("dashboard/widgets/CompareStatsWidget.tsx");
function href(kpi) {
    const match = widget.match(new RegExp('links\\?\\.'+kpi+' \\?\\? "([^"]+)"'));
    assert.ok(match,kpi);
    return new URL(match[1],"https://test.invalid").search;
}
function apply(state) {
    return ComposeFilters({...state,familySelected:null});
}
for(const [kpi,expected,price,euro,zero] of [
    ["lower","dfval=-0.1&dfcat=1&disp=1&cdl=03",-0.1,false,false],
    ["highter","dfval=0&dfcat=0&disp=1&cdl=03",0,true,true],
    ["totale","disp=1&cdl=03",0,false,false]
]) test(kpi+" KPI: initial query equals Apply Filters",()=>{
    const s=ReadCompareURLFilters(href(kpi));
    assert.equal(s.priceFilter,price);
    assert.equal(s.dfValue,euro);
    assert.equal(s.zeroPriceFilterActive,zero);
    assert.equal(s.DispWithout0,true);
    assert.equal(s.codiceListino.codice,"03");
    assert.equal(s.query,expected);
    assert.equal(apply(s),expected);
});
test("dfcat and dfval hydrate independently, in either URL order",()=>{
    for(const search of ["?dfval=-0.1&dfcat=0&disp=1","?disp=1&dfcat=0&dfval=-0.1"]) {
        const s=ReadCompareURLFilters(search);
        assert.equal(s.priceFilter,-0.1);assert.equal(s.dfValue,true);
        assert.equal(s.query,"dfval=-0.1&dfcat=0&disp=1&cdl=03");
        assert.equal(apply(s),s.query);
    }
});
test("explicit zero is not the regular unset price filter; removing it restores unfiltered query",()=>{
    const state=ReadCompareURLFilters(href("highter"));
    assert.equal(apply({...state,zeroPriceFilterActive:false}),"disp=1&cdl=03");
    for(const search of ["?dfcat=0","?dfval=oops&dfcat=0","?dfval=0&dfcat=2","?dfval=&dfcat=0"]) {
        assert.doesNotMatch(ReadCompareURLFilters(search).query,/dfval|dfcat/);
    }
});
test("controlled URL filters and listino compose consistently; selectors not rewritten",()=>{
    const s=ReadCompareURLFilters("?dfval=2&dfcat=1&nt=1&scd=P01&cdl=04&byid=abc&skip=0");
    assert.equal(s.query,"byid=abc&dfval=2&dfcat=1&nt=1&scd=P01&cdl=04");
    assert.equal(apply(s),"dfval=2&dfcat=1&nt=1&scd=P01&cdl=04");
});
test("production wiring uses hydrated query and retains zero filter in Apply and pagination",()=>{
    const main=read("compare/index.tsx"),panel=read("compare/filter/index.tsx"),hook=read("compare/hook/useCompare.ts");
    assert.match(main,/const filters = ReadCompareURLFilters\(window.location.search\)/);
    assert.match(main,/setPriceFilter\(filters.priceFilter\);\s*setZeroPriceFilterActive\(filters.zeroPriceFilterActive\);\s*setdfValue\(filters.dfValue\)/);
    assert.match(main,/setCodiceListino\(filters.codiceListino\);\s*return filters.query/);
    assert.match(main,/const query = AssaignURLParametsToState\(\);\s*UpdateTablePrice\(query, \{ reset: true \}\)/);
    assert.match(main,/const infiniteScroll = \(\) => \{[\s\S]*?zeroPriceFilterActive,/);
    assert.match(main,/zeroPriceFilterActive=\{zeroPriceFilterActive\}/);
    assert.match(panel,/const query = ComposeFilters\(\{[\s\S]*?zeroPriceFilterActive,[\s\S]*?SendFiltersAPI\(query\)/);
    assert.match(hook,/setZeroPriceFilterActive\(false\);\s*setPriceFilterValue\(value\)/);
});
