const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const read = f => fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
function load(f) {
    const exports = {};
    const out = ts.transpileModule(read(f.startsWith('apps/') ? f : 'packages/theme-system/src/'+f),{ compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true });
    assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);
    vm.runInNewContext(out.outputText,{exports}); return exports;
}
const {getSemanticThemeTokens}=load('tokens.ts');
function luminance(hex) {
    assert.match(hex,/^#[0-9a-f]{6}$/i);
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const {operationalSharedStyles}=load('operationalSharedPresentation.ts');
const styles=operationalSharedStyles['@layer components'];
function literals(f,body){
 const src=ts.createSourceFile(f,body,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);assert.equal(src.parseDiagnostics.length,0,f);
 // SyntaxKind numeric values are compiler-version dependent; use stable predicate labels.
 const found=[];
 function visit(n){
  const kind=ts.isStringLiteral(n)?'StringLiteral':ts.isNoSubstitutionTemplateLiteral(n)?'NoSubstitutionTemplateLiteral':ts.isTemplateHead(n)?'TemplateHead':ts.isTemplateMiddle(n)?'TemplateMiddle':ts.isTemplateTail(n)?'TemplateTail':null;
  if(kind)found.push({start:n.getStart(src),end:n.end,raw:body.slice(n.getStart(src),n.end),kind});
  ts.forEachChild(n,visit);
 }
 visit(src);return found;
}
function hash(s){return crypto.createHash('sha256').update(s).digest('hex')}
function fingerprint(f,body,changes,side,comments=[]){body=body.replace(/\r\n/g,'\n');
 for(const [i,c] of comments.entries()){const raw=c[side==='before'?0:1];assert.equal(body.split(raw).length-1,1,`${f}: comment ${i}`);body=body.replace(raw,`<presentation-comment:${i}>`);}
const nodes=literals(f,body),edits=[];for(const c of changes){const n=nodes[c.i];assert.ok(n,`${f}: missing literal ${c.i}`);assert.equal(n.kind,c.kind);assert.equal(n.raw,c[side],`${f}: literal ${c.i}`);edits.push([n.start,n.end,`<presentation:${c.i}>`]);}for(const [a,b,v] of edits.sort((x,y)=>y[0]-x[0]))body=body.slice(0,a)+v+body.slice(b);return hash(body);}


const contracts = {
  "apps/nex-legacy/src/layouts/mepaTools/features/overview/documentPreview.tsx": {
    "sha256": "aa8c7bc0879658eaeea6676be60c1cac3f9d9283c0ae409538826c64f13377f6",
    "changes": [
      {
        "i": 14,
        "kind": "StringLiteral",
        "before": "\"bg-red-50 text-red-600 ring-red-100 dark:bg-red-950/30 dark:text-red-300 dark:ring-red-900/40\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 15,
        "kind": "StringLiteral",
        "before": "\"text-red-600 dark:text-red-300\"",
        "after": "\"nex-op-danger\""
      },
      {
        "i": 16,
        "kind": "StringLiteral",
        "before": "\"bg-red-50 text-red-700 ring-red-100 dark:bg-red-950/30 dark:text-red-200 dark:ring-red-900/40\"",
        "after": "\"nex-op-status-danger\""
      },
      {
        "i": 17,
        "kind": "StringLiteral",
        "before": "\"bg-blue-50 text-blue-600 ring-blue-100 dark:bg-blue-950/30 dark:text-blue-300 dark:ring-blue-900/40\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 18,
        "kind": "StringLiteral",
        "before": "\"text-blue-600 dark:text-blue-300\"",
        "after": "\"nex-op-info\""
      },
      {
        "i": 19,
        "kind": "StringLiteral",
        "before": "\"bg-blue-50 text-blue-700 ring-blue-100 dark:bg-blue-950/30 dark:text-blue-200 dark:ring-blue-900/40\"",
        "after": "\"nex-op-status-info\""
      },
      {
        "i": 20,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-300 dark:ring-emerald-900/40\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 21,
        "kind": "StringLiteral",
        "before": "\"text-emerald-600 dark:text-emerald-300\"",
        "after": "\"nex-op-panel-success-text\""
      },
      {
        "i": 22,
        "kind": "StringLiteral",
        "before": "\"bg-emerald-50 text-emerald-700 ring-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-200 dark:ring-emerald-900/40\"",
        "after": "\"nex-op-status-success\""
      },
      {
        "i": 23,
        "kind": "StringLiteral",
        "before": "\"bg-teal-50 text-teal-600 ring-teal-100 dark:bg-teal-950/30 dark:text-teal-300 dark:ring-teal-900/40\"",
        "after": "\"nex-op-document-type-core\""
      },
      {
        "i": 24,
        "kind": "StringLiteral",
        "before": "\"text-teal-600 dark:text-teal-300\"",
        "after": "\"nex-op-product-core-text\""
      },
      {
        "i": 25,
        "kind": "StringLiteral",
        "before": "\"bg-teal-50 text-teal-700 ring-teal-100 dark:bg-teal-950/30 dark:text-teal-200 dark:ring-teal-900/40\"",
        "after": "\"nex-op-document-type-core\""
      },
      {
        "i": 26,
        "kind": "StringLiteral",
        "before": "\"bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:ring-amber-900/40\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 27,
        "kind": "StringLiteral",
        "before": "\"text-amber-600 dark:text-amber-300\"",
        "after": "\"nex-op-warning\""
      },
      {
        "i": 28,
        "kind": "StringLiteral",
        "before": "\"bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-900/40\"",
        "after": "\"nex-op-status-warning\""
      },
      {
        "i": 29,
        "kind": "StringLiteral",
        "before": "\"bg-purple-50 text-purple-600 ring-purple-100 dark:bg-purple-950/30 dark:text-purple-300 dark:ring-purple-900/40\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 30,
        "kind": "StringLiteral",
        "before": "\"text-purple-600 dark:text-purple-300\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 31,
        "kind": "StringLiteral",
        "before": "\"bg-purple-50 text-purple-700 ring-purple-100 dark:bg-purple-950/30 dark:text-purple-200 dark:ring-purple-900/40\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 32,
        "kind": "StringLiteral",
        "before": "\"bg-violet-50 text-violet-600 ring-violet-100 dark:bg-violet-950/30 dark:text-violet-300 dark:ring-violet-900/40\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 33,
        "kind": "StringLiteral",
        "before": "\"text-violet-600 dark:text-violet-300\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 34,
        "kind": "StringLiteral",
        "before": "\"bg-violet-50 text-violet-700 ring-violet-100 dark:bg-violet-950/30 dark:text-violet-200 dark:ring-violet-900/40\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 35,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 text-slate-600 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 36,
        "kind": "StringLiteral",
        "before": "\"text-slate-600 dark:text-neutral-300\"",
        "after": "\"nex-op-secondary\""
      },
      {
        "i": 37,
        "kind": "StringLiteral",
        "before": "\"bg-slate-100 text-slate-600 ring-slate-200 dark:bg-neutral-800 dark:text-neutral-300 dark:ring-neutral-700\"",
        "after": "\"nex-op-status-neutral\""
      },
      {
        "i": 130,
        "kind": "StringLiteral",
        "before": "\"group px-3 py-3 transition hover:bg-slate-50/80 dark:hover:bg-neutral-900/60\"",
        "after": "\"group px-3 py-3 transition nex-op-hover\""
      },
      {
        "i": 134,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 h-4 w-4 shrink-0 text-emerald-500\"",
        "after": "\"mt-0.5 h-4 w-4 shrink-0 nex-op-panel-success-text\""
      },
      {
        "i": 136,
        "kind": "StringLiteral",
        "before": "\"mt-0.5 h-4 w-4 shrink-0 text-amber-500\"",
        "after": "\"mt-0.5 h-4 w-4 shrink-0 nex-op-warning\""
      },
      {
        "i": 138,
        "kind": "StringLiteral",
        "before": "\"min-w-0 flex-1 truncate text-sm font-black text-slate-900 dark:text-neutral-100\"",
        "after": "\"min-w-0 flex-1 truncate text-sm font-black nex-op-text\""
      },
      {
        "i": 139,
        "kind": "StringLiteral",
        "before": "\"mt-1 grid min-w-0 gap-1 text-xs text-slate-500 dark:text-neutral-400\"",
        "after": "\"mt-1 grid min-w-0 gap-1 text-xs nex-op-secondary\""
      },
      {
        "i": 140,
        "kind": "StringLiteral",
        "before": "\"truncate font-semibold uppercase tracking-[0.04em] text-slate-400 dark:text-neutral-500\"",
        "after": "\"truncate font-semibold uppercase tracking-[0.04em] nex-op-secondary\""
      },
      {
        "i": 145,
        "kind": "StringLiteral",
        "before": "\"h-1 w-1 rounded-full bg-slate-300 dark:bg-neutral-700\"",
        "after": "\"h-1 w-1 rounded-full nex-op-status-dot\""
      },
      {
        "i": 151,
        "kind": "StringLiteral",
        "before": "\"inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-red-100 text-red-500 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/40 dark:text-red-300 dark:hover:bg-red-950/30\"",
        "after": "\"inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border nex-op-panel-danger-border nex-op-danger transition nex-op-portfolio-danger-hover nex-op-focus disabled:cursor-not-allowed disabled:opacity-50\""
      },
      {
        "i": 157,
        "kind": "StringLiteral",
        "before": "\"min-w-0 truncate rounded-full bg-slate-100 px-2.5 py-1 text-center text-[11px] font-black text-slate-600 dark:bg-neutral-800 dark:text-neutral-300\"",
        "after": "\"min-w-0 truncate rounded-full nex-op-panel-subtle px-2.5 py-1 text-center text-[11px] font-black nex-op-secondary\""
      }
    ]
  },
  "apps/nex-legacy/src/layouts/mepaTools/features/documents/FDColorPicker.tsx": {
    "sha256": "6acd300f26778d28a9e168ffeaa427eb015914e8bbfd44d665f9be7697b9976f",
    "changes": [
      {
        "i": 27,
        "kind": "TemplateHead",
        "before": "`h-5 w-5 shrink-0 rounded-full border border-black/10 shadow-sm ${",
        "after": "`h-5 w-5 shrink-0 rounded-full border nex-op-field-border shadow-sm ${"
      },
      {
        "i": 30,
        "kind": "StringLiteral",
        "before": "\"truncate text-xs font-semibold text-slate-700 dark:text-neutral-200\"",
        "after": "\"truncate text-xs font-semibold nex-fd-overlay-text\""
      },
      {
        "i": 31,
        "kind": "TemplateHead",
        "before": "`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${",
        "after": "`h-3.5 w-3.5 shrink-0 nex-fd-overlay-secondary transition-transform ${"
      },
      {
        "i": 42,
        "kind": "TemplateHead",
        "before": "`h-5 w-5 rounded-full border border-black/10 shadow-sm ${",
        "after": "`h-5 w-5 rounded-full border nex-op-field-border shadow-sm ${"
      },
      {
        "i": 56,
        "kind": "TemplateHead",
        "before": "`relative flex h-7 w-7 items-center justify-center rounded-full border border-black/10 shadow-sm transition-transform group-hover:scale-110 ${",
        "after": "`relative flex h-7 w-7 items-center justify-center rounded-full border nex-op-field-border shadow-sm transition-transform group-hover:scale-110 ${"
      },
      {
        "i": 62,
        "kind": "TemplateHead",
        "before": "`h-4 w-4 shrink-0 rounded-full border border-black/10 ${",
        "after": "`h-4 w-4 shrink-0 rounded-full border nex-op-field-border ${"
      }
    ]
  }
};
const protectedFiles = {
  "apps/nex-legacy/src/layouts/mepaTools/features/documents/documentTags.ts": "4f44b6fd78336ffa1c46c2c2d91e7dda5339dd0da8df20eb56b6b40e1caafbd9",
  "apps/nex-legacy/src/layouts/mepaTools/types.ts": "8f9868481fce4ed1f9d30a657621299c9eb9fde81d3532f5d2a062c109e8e26d",
  "apps/nex-legacy/src/assets/palette/palette.ts": "455fda156d4a1dcbb3f145dc50e40f9f62fa08c994b76ee6756dd9c79e71aec5"
};

const [preview,picker]=Object.keys(contracts);
const {fdPresentationStyles}=load('fdPresentation.ts');
for(const mode of ['light','dark']) for(const accent of ['core','blue','violet','emerald']) test(`MEPA document preview and tag chrome ${mode}/${accent}: file type, row, delete, swatch boundary and focus contrast`,()=>{
 const t=getSemanticThemeTokens({mode,accent}),get=k=>t['--nex-color-'+k];
 const resolve=v=>v.replace(/var\((--nex-[\w-]+)\)/g,(_,k)=>{assert.ok(t[k],k);return t[k];});
 const pair=(a,b,min=4.5)=>assert.ok(contrast(a,b)>=min,`${mode}/${accent}: ${a}/${b}: ${contrast(a,b)}`);
 for(const bg of ['surface','surface-subtle','hover']){for(const r of ['text-primary','text-secondary','danger','success','warning'])pair(get(r),get(bg));pair(get('focus-ring'),get(bg),3);pair(get('border-strong'),get(bg),3);}
 for(const role of ['neutral','info','warning','danger','success']){const r=styles['.nex-op-status-'+role];pair(resolve(r.color),resolve(r.backgroundColor));}
 const core=styles['.nex-op-document-type-core'];assert.equal(resolve(core.backgroundColor),get('core-soft'));assert.equal(resolve(core.color),get('core-ink'));pair(resolve(core.color),resolve(core.backgroundColor));pair(resolve(core['--tw-ring-color']),resolve(core.backgroundColor),3);
 pair(get('danger'),resolve(styles['.nex-op-portfolio-danger-hover:enabled:hover'].backgroundColor));assert.equal(resolve(styles['.nex-op-panel-danger-border'].borderColor),get('danger'));
 assert.equal(resolve(styles['.nex-op-field-border'].borderColor),get('border-strong'));
 pair(resolve(fdPresentationStyles['.nex-fd-overlay-text'].color),get('surface'));pair(resolve(fdPresentationStyles['.nex-fd-overlay-secondary'].color),get('surface'));
});
test('MEPA document preview and tag picker retain exact non-presentation source, geometry and approved literals',()=>{
 const selectors=new Set([...Object.keys(styles),...Object.keys(operationalSharedStyles),...Object.keys(fdPresentationStyles)].flatMap(s=>s.match(/\.nex-(?:op|fd)-[\w-]+/g)||[]));
 for(const [f,c] of Object.entries(contracts)){const s=read(f);assert.equal(fingerprint(f,s,c.changes,'after'),c.sha256);assert.equal(fingerprint(f,s.replace(/\n/g,'\r\n'),c.changes,'after'),c.sha256);
 const residual=s.match(/(?<![\w-])(?:bg|text|border|divide|ring(?:-offset)?|shadow|outline|from|via|to)-(?:slate|gray|neutral|red|amber|emerald|blue|violet|purple|fuchsia|sky|rose|orange|cyan|teal|white|black)(?:-\d+)?\b/g)||[];
 assert.deepEqual(residual,f===picker?['text-neutral-900','text-white']:[]);
 assert.doesNotMatch(s,/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i);
 for(const cls of s.matchAll(/\bnex-(?:op|fd)-[\w-]+/g))assert.ok(selectors.has('.'+cls[0]),cls[0]);}
 for(const [f,h] of Object.entries(protectedFiles))assert.equal(hash(read(f)),h,f);
});
test('MEPA document preview and tag picker fingerprints reject metadata, filtering, deletion, selection and layout edits',()=>{
 const mutations=[[preview,[['doc.documentTitle ?? doc.originalFileName','doc.originalFileName ?? doc.documentTitle'],['return getExtensionFromMimeType(doc.mimeType);','return "pdf";'],['doc.processedByAgents ||','doc.processedByAgents &&'],['doc.chunkCount ?? doc.extraction?.indexedChunks','doc.extraction?.indexedChunks ?? doc.chunkCount'],['isTenderCorpusWorkspaceDocument(doc) &&','isTenderCorpusWorkspaceDocument(doc) ||'],['["DELETED", "SUPERSEDED"]','["DELETED"]'],['.slice(0, limit)','.slice(0, 1)'],['onClick={() => onDelete(documentId)}','onClick={() => onDelete("")}'],['disabled={isDeleting}','disabled={false}'],['h-11 w-11','h-12 w-11']]], [picker,[['onChange(color);','onChange("primary");'],['setOpen(false);','setOpen(true);'],['option.value === value','option.value !== value'],['aria-pressed={selected}','aria-pressed={false}'],['palette[option.value as FDColor]','palette.primary'],['grid-cols-4','grid-cols-3']]]];
 for(const [f,edits] of mutations){const s=read(f),c=contracts[f];for(const [a,b] of edits){const changed=s.replace(a,b);assert.notEqual(changed,s,a);let got;try{got=fingerprint(f,changed,c.changes,'after')}catch(e){assert.ok(e instanceof assert.AssertionError);continue;}assert.notEqual(got,c.sha256,a);}}
});
test('MEPA file type mappings and stored tag color catalog remain distinct from semantic UI chrome',()=>{
 const s=read(preview),p=read(picker),tag=load(Object.keys(protectedFiles)[0]),palette=load(Object.keys(protectedFiles)[2]).palette;
 assert.deepEqual(Array.from(tag.DOCUMENT_TAG_COLOR_OPTIONS,x=>x.value),['primary','secondary','info','success','warning','error','purple','lightPurple','teal','light','neutral','dark']);
 assert.equal(Object.keys(tag.documentTagColorClass).length,12);for(const option of tag.DOCUMENT_TAG_COLOR_OPTIONS){assert.ok(tag.documentTagColorClass[option.value]);assert.ok(palette[option.value]);assert.equal(tag.asFDColor(option.value),option.value);}
 const catalog=[{tagId:'a',color:'primary',label:'A'},{tagId:'b',color:'secondary',label:'B'}];assert.deepEqual(Array.from(tag.resolveDocumentTags(['b','missing','a'],catalog),x=>x.tagId),['b','a']);
 for(const x of ['tone: "red", Icon: FiFileText','tone: "blue", Icon: FiFileText','tone: "emerald", Icon: FiGrid','tone: "teal", Icon: FiGrid','tone: "amber", Icon: FiArchive','tone: "purple", Icon: FiImage','tone: "violet", Icon: FiCode','tone: "slate", Icon: FiFile','documentStatusBadgeClass(status)','onClick={() => onDelete(documentId)}','disabled={isDeleting}'])assert.ok(s.includes(x),x);
 for(const x of ['palette[selectedOption.value as FDColor] ?? palette.neutral','palette[option.value as FDColor] ?? palette.neutral','onChange(color);','aria-pressed={selected}','onClick={() => handleSelect(option.value)}','selectedIconClass(option.value)','portal'])assert.ok(p.includes(x),x);
});
let globalStylesPath;try{globalStylesPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('real MUI emits document type, delete, swatch boundary and focus selectors',{skip:!globalStylesPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(globalStylesPath).default;const markup=renderToString(React.createElement(GlobalStyles,{styles:operationalSharedStyles}))+renderToString(React.createElement(GlobalStyles,{styles:fdPresentationStyles}));
 for(const key of ['.nex-op-document-type-core','.nex-op-panel-danger-border','.nex-op-portfolio-danger-hover:enabled:hover','.nex-op-field-border','.nex-op-focus:focus-visible','.nex-fd-overlay-text','.nex-fd-overlay-secondary'])assert.ok(markup.includes(key),key);
});
