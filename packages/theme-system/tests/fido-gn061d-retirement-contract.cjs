// GN-06.1D: preserve the exact retired sources only in test evidence.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../..');
const history=require('./fido-gn061d-retirement-history.json');
const fixedHashes={
  "apps/nex-legacy/src/layouts/fido/management/VirtuosoGridVI.js": "49d2fb13ff4853df34e68091d360fc74830a04bdb78c406aeee0fa156a6bc321",
  "apps/nex-legacy/src/layouts/fido/management/extraPanel/chrono.tsx": "4ffb408c16c4a28f5bdbda6aa98670f4d35c516579d3af061937ebdae2b9a763",
  "apps/nex-legacy/src/layouts/fido/management/extraPanel/note.tsx": "7f29ded93ca1f16aa7d5d756f3665054eeba6e0b39b99b240105e941e5e07b91",
  "apps/nex-legacy/src/layouts/fido/management/fetch/changeFieldValue.js": "81eb20c37e3b51caf807f630be538ef48bf29a6f80311c4ce2bc83bb76edc513",
  "apps/nex-legacy/src/layouts/fido/management/fetch/changeStatus.js": "d10afd3a1bc0c1b38ee8530907b2494021f60ec90ec4752bb92d2379a0128021",
  "apps/nex-legacy/src/layouts/fido/management/fetch/data.js": "96c9b3f6ce936956b7e9b5928822922915ae176b18aaa7a31f683f7374feee28",
  "apps/nex-legacy/src/layouts/fido/management/fetch/excel.ts": "27b90ce8ed8eecf146bb2908b14e99ca970e97cbc40b6c01872c6b2ba8f36d73",
  "apps/nex-legacy/src/layouts/fido/management/fetch/filters/parmsData.tsx": "fdea9b02465bcff15ab4d94e841aace0350e9523c3eb497e28e1ba159490245b",
  "apps/nex-legacy/src/layouts/fido/management/fetch/filters/search.tsx": "73bc0c4298af7ebead02fffd58e77af87a9c9f948e7dacc586ba4f615ae57b8f",
  "apps/nex-legacy/src/layouts/fido/management/fetch/takeRequest.js": "3a075db3f447b5bacefbc510b3e558a9f85d4bb42d6f6f725013f5a18bee55cb",
  "apps/nex-legacy/src/layouts/fido/management/filters/index.tsx": "bac9695d5ecf34092d4dfdf8d6de2087ad83b7b00ad4371a569b3f7760c29878",
  "apps/nex-legacy/src/layouts/fido/management/index.tsx": "e5f3111b304975858ad0f771e135bfefbe5d8789f4ef25c725cd38beed1793d5",
  "apps/nex-legacy/src/layouts/fido/management/itemBoxStyled.js": "1a0595da4b335665b2b40da57b9d86694a8f112ac2684cf2501fa9ddff25b9ca",
  "apps/nex-legacy/src/layouts/fido/management/overview/Overview.js": "5a2b5607455cc99f11a1b97576638eea464eb42d34ccdc151bc7ed396849bcd2",
  "apps/nex-legacy/src/layouts/fido/management/overview/index.js": "2ade84fc29a4818f9b607b43b089f02b73854e0733d4e2104da3922f2dfca723",
  "apps/nex-legacy/src/layouts/fido/management/style.css": "b9eab6e75346997ef8958bf52688dc4f9dfc127cf50996c8f9562dd2cd538566",
  "apps/nex-legacy/src/examples/ReqFidoStatus/ReqFidoStatusRoot.ts": "5cd9d9e155c20ece56edf7d8454a41d438ca676272180c0d7066d512bd4169f6",
  "apps/nex-legacy/src/examples/ReqFidoStatus/index.tsx": "54365327bb1b3d0de47e6381ac8f0c143fd6ea3e528066310f68f1c81ce025ae"
};
function retiredSource(file){
 const entry=history[file];assert.ok(entry && Object.hasOwn(fixedHashes,file),file);
 assert.equal(fs.existsSync(path.join(root,file)),false,file+': retired runtime source reappeared');
 assert.equal(entry.sha256,fixedHashes[file],file+': retirement provenance');
 assert.equal(crypto.createHash('sha256').update(entry.source).digest('hex'),fixedHashes[file],file+': retirement source integrity');
 return entry.source;
}
exports.retiredSource=retiredSource;
exports.readWithRetirementHistory=file=>Object.hasOwn(fixedHashes,file)?retiredSource(file):fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n');
exports.retiredPaths=Object.keys(fixedHashes);
