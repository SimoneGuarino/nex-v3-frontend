const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const co='apps/nex-legacy/src/layouts/sinistriCoface/';
const bar=read(co+'components/CofaceTopBar.tsx'),page=read(co+'index.tsx');
const css=read('apps/nex-legacy/src/examples/Sidenav/adaptiveNavigation.css');
test('shared shell sticky is above isolated local toolbar, not beneath it',()=>{
    assert.match(css,/\.nex-adaptive-topbar\s*\{[^}]*position:\s*sticky;[^}]*top:\s*0;[^}]*z-index:\s*1;/);
    assert.match(page,/<div className="isolate shrink-0 pb-6">\s*<CofaceTopBar/);
    assert.match(bar,/className="sticky z-\[2\][^"]*"\s*style=\{\{ top: navbarHeight \}\}/);
    assert.doesNotMatch(bar,/sticky top-0/);
});
function fixture(hasNavbar=true,hasObserver=true){
    let height=64,observed=null,callback=null,listener=null,disconnects=0;
    const offsets=[];
    const navbar={getBoundingClientRect:()=>({height})};
    const doc={querySelector:s=>{assert.equal(s,'header.nex-adaptive-topbar');return hasNavbar?navbar:null}};
    const win={addEventListener:(name,fn)=>{assert.equal(name,'resize');listener=fn},removeEventListener:(name,fn)=>{assert.equal(name,'resize');assert.equal(fn,listener);listener=null}};
    const Observer=hasObserver?class{
        constructor(fn){callback=fn}
        observe(el){observed=el}
        disconnect(){disconnects++;observed=null}
    }:undefined;
    const effect=bar.match(/useLayoutEffect\(\(\) => \{([\s\S]*?)\n    \}, \[\]\);/);
    assert.ok(effect);
    const cleanup=new Function('document','window','ResizeObserver','setNavbarHeight',effect[1].replace('querySelector<HTMLElement>','querySelector'))(doc,win,Observer,h=>offsets.push(h));
    return {offsets,navbar,get observed(){return observed},get disconnects(){return disconnects},get listener(){return listener},cleanup,resizeObserver(h){height=h;callback()},resizeWindow(h){height=h;listener()}};
}
test('first measurement, resize observer and window resize use actual border-box height',()=>{
    const f=fixture();assert.deepEqual(f.offsets,[64]);assert.equal(f.observed,f.navbar);
    f.resizeObserver(95.5);f.resizeWindow(71);assert.deepEqual(f.offsets,[64,95.5,71]);
    f.cleanup();assert.equal(f.disconnects,1);assert.equal(f.listener,null);assert.equal(f.observed,null);
});
test('fallback without ResizeObserver and absent shell remain safe',()=>{
    const f=fixture(true,false);f.resizeWindow(84);assert.deepEqual(f.offsets,[64,84]);f.cleanup();assert.equal(f.listener,null);
    const standalone=fixture(false);assert.deepEqual(standalone.offsets,[]);assert.equal(standalone.cleanup,undefined);assert.equal(standalone.listener,null);
});
