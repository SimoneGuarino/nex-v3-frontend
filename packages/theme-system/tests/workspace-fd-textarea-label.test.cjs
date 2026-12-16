const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const file='packages/fd-ui/src/components/UI/input/FDTextArea.tsx';
test('FDTextArea static label precedes the field, uses the same semantic label as FDInput and retains accessible association',()=>{
 const s=read(file),input=read('packages/fd-ui/src/components/UI/input/FDInput.tsx');
 const label=s.slice(s.indexOf('{(label && !animatedLabel)'),s.indexOf('<MotionTextArea'));
 assert.match(label,/htmlFor=\{inputId\}/);
 assert.match(label,/pointer-events-none select-none nex-fd-field-muted/);
 assert.match(input,/pointer-events-none select-none nex-fd-field-muted/);
 assert.equal((s.match(/label && !animatedLabel/g)||[]).length,1);
 assert.match(s,/<MotionTextArea[\s\S]*?id=\{inputId\}/);
 assert.match(s,/label && animatedLabel/);
});
test('group inspector keeps the shared FD textarea with three stable rows and explains protected keys',()=>{
 const s=read('apps/access-builder/src/components/GroupInspectorPanel.tsx');
 assert.match(s,/<FDTextArea label="Descrizione" variant="filled" size="sm" animatedLabel=\{false\}[^\n]*rows=\{3\} autoResize=\{false\}/);
 assert.match(s,/maxLength=\{2000\}/);
 assert.match(s,/helperText=\{system \? "Chiave vincolata dal sistema/);
 assert.doesNotMatch(s,/<textarea\b/);
});
test('exact historical P07 and FD Evolution contracts reverse without accepting unrelated drift',()=>{
 const s=read(file);
 const {undoFunctionalMotion}=require('./functional-motion-contract.cjs');
 const {undoOperational}=require('./fd-operational-evolution-contract.cjs');
 const crypto=require('node:crypto'),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
 assert.equal(hash(undoFunctionalMotion(file,s)),require('./functional-motion-contract.cjs').contracts[file].before);
 assert.equal(hash(undoOperational(file,s)),require('./fd-evolution-contract.cjs')[file].after);
 assert.throws(()=>undoFunctionalMotion(file,s+'\n// drift'));
 assert.throws(()=>undoFunctionalMotion(file,s+'\n// drift',false));
});
