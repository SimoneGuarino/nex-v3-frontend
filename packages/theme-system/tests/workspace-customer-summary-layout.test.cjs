"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../../..");
const folder="apps/nex-legacy/src/components/UI/panels/customersPanel/";
const read=file=>fs.readFileSync(path.join(root,folder,file),"utf8");
const main=read("index.tsx"),summary=read("components/CustomersPanelSummaryContent.tsx"),card=read("customerProfile/CustomerProfileSummaryCard.tsx"),original=read("sections/ProfilazioneNex.tsx"),profile=read("customerProfile/ProfilePanelContent.tsx"),attachments=read("customerAttachments/CustomerAttachmentsSummaryCard.tsx"),container=read("components/sectionUi/SectionContainer.tsx");
test("single intrinsic layout orders anagrafica, attachments, profile, fido, without fixed height or shrinking",()=>{
    assert.match(summary,/className="grid w-full min-w-0 grid-cols-1 content-start gap-3" data-customer-summary-grid/);
    assert.ok(summary.indexOf('key: "anagrafica"')<summary.indexOf('key: "attachments"'));
    assert.ok(summary.indexOf('key: "attachments"')<summary.indexOf('key: "profilazione"'));
    assert.ok(summary.indexOf('key: "profilazione"')<summary.indexOf('key: "fido"'));
    assert.match(summary,/content: attachmentsSummaryCard/);
    assert.equal((main.match(/<CustomerAttachmentsSummaryCard\b/g)||[]).length,1);
    assert.match(main,/attachmentsSummaryCard=\{!tourMockPayload/);
    assert.match(main,/trailingAction=\{!tourMockPayload/);
});
test("existing NEX profile card restores internal, external and interview status without another fetch",()=>{
    assert.match(card,/<ProfilazioneNex mode="summary" customerCode=\{customerCode\} profile=\{null\} options=\{null\}/);
    assert.match(card,/summary=\{overview.summary\}/);
    assert.match(card,/readProfileOverview\(customerCode, controller, getCustomerProfileSummary\)/);
    assert.match(original,/SectionBlock title="Interna"/);
    assert.match(original,/SectionBlock title="Esterna"/);
    assert.match(original,/SectionBlock title="Intervista"/);
    assert.match(original,/Gestita per visite/);
    assert.match(original,/Vai all'intervista/);
    assert.match(original,/if \(value == null\) return "—"/);
});
test("details and direct interview open distinct authorized workspace tabs, external-only remains external",()=>{
    assert.match(main,/setProfileInitialTab\("INTERNAL"\); openDetails\("profilazione"\)/);
    assert.match(main,/setProfileInitialTab\("INTERVIEW"\); openDetails\("profilazione"\)/);
    assert.match(main,/initialTab=\{profileInitialTab\}/);
    assert.match(profile,/initialTab=\{externalOnly \? "EXTERNAL" : initialTab\}/);
    assert.match(container,/event.target !== event.currentTarget/);
});
test("cards wrap on narrow layouts, theme classes unchanged and no raw Tailwind colors",()=>{
    assert.match(original,/grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2/);
    assert.match(original,/title="Intervista" className="min-w-0 sm:col-span-2"/);
    assert.match(attachments,/flex flex-wrap items-center justify-between gap-3/);
    assert.match(attachments,/flex min-w-0 flex-1 basis-52 items-center gap-3/);
    for(const source of [card,attachments,summary]){
        assert.doesNotMatch(source,/(?:bg|text|border)-(?:blue|red|green|gray|slate|white|black|amber|yellow|purple|indigo)(?:-|[" ])/);
    }
});
