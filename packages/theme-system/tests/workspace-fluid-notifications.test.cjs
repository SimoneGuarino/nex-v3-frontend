const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript');
const {contracts,undoFluid}=require('./fluid-notification-contract.cjs');
const root=path.resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const theme='packages/theme-system/src/';
const legacy='apps/nex-legacy/src/components/MessageBox/';
const fd='packages/fd-ui/src/components/UI/feedback/FDSnackbar.tsx';
const renderer=legacy+'ui/MaterialDesignContent/MaterialDesignContent.tsx';
const jsx=(type,props,...children)=>({type,props:props||{},children});
const clsx=(...args)=>args.filter(Boolean).join(' ');
const react={createElement:jsx,Fragment:'Fragment',forwardRef:f=>f,memo:f=>f,useCallback:f=>f,isValidElement:e=>!!e&&typeof e==='object'&&'type'in e};
function load(f,modules={},globals={}){
 const exports={};const out=ts.transpileModule(read(f),{fileName:f,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React,esModuleInterop:true},reportDiagnostics:true});
 assert.equal(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,f);
 vm.runInNewContext(out.outputText,{exports,require:n=>{assert.ok(Object.hasOwn(modules,n),f+' '+n);return modules[n];},...globals},{filename:f});return exports;
}
const motion=load(theme+'fdEvolutionTokens.ts');
const {fluidNotificationStyles:styles}=load(theme+'fluidNotificationPresentation.ts',{'./fdEvolutionTokens':motion});
const {getSemanticThemeTokens}=load(theme+'tokens.ts');
const FD=load(fd,{react,clsx}).default;
const tree=e=>[e,...(e&&typeof e==='object'&&Array.isArray(e.children)?e.children.flatMap(c=>Array.isArray(c)?c.flatMap(tree):tree(c)):[])];
const byClass=(e,c)=>tree(e).find(x=>x?.props?.className===c);
const icons={default:undefined,error:jsx('oldError'),success:jsx('oldSuccess'),warning:jsx('oldWarning'),info:jsx('oldInfo')};
const baseProps={id:'a',variant:'error',iconVariant:icons,message:'Errore',style:{color:'inherit'},className:'custom',hideIconVariant:false};
const dismisses=[];
const adapter=load(renderer,{react,clsx,'@nex/fd-ui':{FDSnackbar:FD},'../../utils/styles':{ComponentClasses:{MuiContent:'notistack-MuiContent',MuiContentVariant:v=>'notistack-MuiContent-'+v}},'../../utils/defaultIconVariants':icons,'../../useSnackbar':()=>({closeSnackbar:id=>dismisses.push(id)})}).default;
test('P08.0B exact presentation deltas parse and reverse; every unapproved mutation fails',()=>{
 for(const [f,c] of Object.entries(contracts)){const s=read(f),before=undoFluid(f,s);assert.equal(undoFluid(f,s.replace(/\n/g,'\r\n')),before);assert.throws(()=>undoFluid(f,s+'\n// drift'));if(c.before!==null)assert.equal(undoFluid(f,before,false),before);assert.equal(ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,f.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS).parseDiagnostics.length,0,f);}
 assert.ok(!contracts[legacy+'SnackbarProvider/SnackbarProvider.tsx']);assert.ok(!contracts['apps/nex-legacy/src/LegacyRoot.tsx']);assert.ok(Object.keys(contracts).every(f=>!f.includes('/layouts/')));
});
test('P08.0B real standard renderer forwards ref, legacy classes, message, title, action and exact dismissal key',()=>{
 const calls=[],ref={current:null},action=jsx('button',{onClick:()=>calls.push('retry')});const e=adapter({...baseProps,title:'NEX AI',progress:68,action:id=>{calls.push(id);return action;}},ref);assert.equal(e.type,FD);assert.equal(e.props.ref,ref);assert.equal(e.props.message,'Errore');assert.equal(e.props.title,'NEX AI');assert.equal(e.props.tone,'error');assert.equal(e.props.progress,68);assert.equal(e.props.icon,undefined);assert.equal(e.props.action,action);assert.equal(e.props.style,baseProps.style);assert.match(e.props.className,/notistack-MuiContent-error custom/);e.props.onDismiss();assert.equal(dismisses.at(-1),'a');assert.deepEqual(calls,['a']);
});
test('P08.0B untyped messages stay intact, AI never masks errors, custom icons and hideIcon remain supported',()=>{
 const custom=jsx('customIcon');assert.equal(adapter({...baseProps,variant:'reportComplete',tone:'ai'},null).props.tone,'ai');assert.equal(adapter({...baseProps,tone:'ai'},null).props.tone,'error');assert.equal(adapter({...baseProps,variant:'reportComplete',type:'warning'},null).props.tone,'warning');assert.equal(adapter({...baseProps,variant:'reportComplete'},null).props.tone,'default');assert.equal(adapter({...baseProps,iconVariant:{...icons,error:custom},hideIconVariant:true},null).props.icon,custom);assert.equal(adapter({...baseProps,iconVariant:{...icons,error:undefined}},null).props.icon,null);assert.equal(adapter({...baseProps,hideIconVariant:true},null).props.hideIcon,true);
});
test('P08.0B MEPA existing close action is keyed, trailing and not duplicated; top-right override remains local',()=>{
 const calls=[];const helper=load('apps/nex-legacy/src/layouts/mepaTools/utils/snackbar.ts',{react,'components/MessageBox':{closeSnackbar:id=>calls.push(id)}}).dismissibleMepaSnackbarOptions('error');const e=adapter({...baseProps,...helper},null);assert.equal(helper.anchorOrigin.vertical,'top');assert.equal(helper.anchorOrigin.horizontal,'right');assert.equal(e.props.onDismiss,undefined);assert.equal(e.props.action,undefined);e.props.trailingAction.props.onClick();assert.deepEqual(calls,['a']);assert.equal(e.props.trailingAction.props['aria-label'],'Chiudi avviso');
});
test('P08.0B FD renderer supports neutral surfaces, accessible status, real progress only, optional title and close',()=>{
 for(const tone of ['default','success','error','warning','info','ai']){
  let closed=0;const e=FD({tone,title:'Titolo',message:'Testo',progress:68,onDismiss:()=>closed++},null);assert.equal(e.props.role,['error','warning'].includes(tone)?'alert':'status');assert.equal(e.props['data-tone'],tone);assert.equal(byClass(e,'nex-fluid-snackbar-title').children[0],'Titolo');assert.equal(tree(e).find(x=>x?.type==='progress').props.value,68);assert.ok(byClass(e,'nex-fluid-snackbar-icon'));const close=byClass(e,'nex-fluid-snackbar-close');assert.equal(close.props.type,'button');assert.equal(close.props['aria-label'],'Chiudi notifica');close.props.onClick();assert.equal(closed,1);
 }
 for(const n of [undefined,null,NaN,Infinity,-1,101])assert.ok(!tree(FD({message:'x',progress:n,hideIcon:true},null)).some(x=>x?.type==='progress'));
 assert.equal(tree(FD({progress:0},null)).find(x=>x?.type==='progress').props.value,0);assert.ok(!byClass(FD({message:'x',hideIcon:true},null),'nex-fluid-snackbar-icon'));assert.ok(!byClass(FD({message:'x'},null),'nex-fluid-snackbar-title'));
});
function luminance(hex){assert.match(hex,/^#[0-9a-f]{6}$/i);const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
test('P08.0B all eight theme combinations use the existing 52 colors with contrast for text, semantic icons and markers',()=>{
 for(const mode of ['light','dark'])for(const accent of ['core','blue','violet','emerald']){const t=getSemanticThemeTokens({mode,accent}),v=x=>t['--nex-color-'+x];assert.equal(Object.keys(t).length,52);for(const n of JSON.stringify(styles).match(/--nex-color-[\w-]+/g)||[])assert.ok(t[n],n);for(const a of ['text-primary','text-secondary','text-muted'])for(const b of ['surface-overlay','surface-elevated'])assert.ok(contrast(v(a),v(b))>=4.5,mode+'/'+a+'/'+b);for(const [a,b] of [['success','success-soft'],['danger','danger-soft'],['warning','warning-soft'],['info','info-soft'],['evolution-ink','surface-subtle']]){assert.ok(contrast(v(a),v(b))>=4.5,mode+'/'+a);assert.ok(contrast(v(a),v('surface-overlay'))>=3,mode+'/'+a);}}
 assert.doesNotMatch(JSON.stringify(styles),/#[0-9a-f]{3,8}\b|rgba?\(/i);assert.match(read(theme+'provider.tsx'),/<GlobalStyles styles=\{fluidNotificationStyles\} \/>/);assert.equal(motion.fdNotificationGeometry.width,360);assert.equal(motion.fdNotificationGeometry.gap,10);
});
const merge=load(legacy+'SnackbarProvider/merger.ts',{'../transitions/Slide':'Slide','../utils/defaultIconVariants':icons,'@nex/theme-system':motion});
function provider(props={}){
 class Component{constructor(props){this.props=props;}setState(update){this.state={...this.state,...(typeof update==='function'?update(this.state):update)};}}
 const util=load(legacy+'utils/index.ts');const chain=load(legacy+'utils/createChainedFunction.ts').default;
 const mod=load(legacy+'SnackbarProvider/SnackbarProvider.tsx',{react:{...react,Component},'react-dom':{createPortal:x=>x},clsx,'../SnackbarContext':{Provider:'Provider'},'../utils':util,'./merger':merge,'../SnackbarItem':'Item','../SnackbarContainer':'Container','../utils/warning':()=>{},'../utils/createChainedFunction':chain});return new mod.default(props);
}
test('P08.0B actual provider preserves keyed queue, deduplication, persistence, options and callbacks at three-item capacity',()=>{
 const calls=[];const p=provider({preventDuplicate:true});p.enqueueSnackbar('one',{key:'one',persist:true});p.enqueueSnackbar('two',{key:'two',onClose:(e,r,k)=>calls.push([r,k])});p.enqueueSnackbar('two',{key:'two'});p.enqueueSnackbar('three',{key:'three',anchorOrigin:{vertical:'top',horizontal:'right'},autoHideDuration:null,progress:68});assert.equal(p.maxSnack,3);assert.equal(p.state.snacks.length,3);assert.equal(p.state.snacks[0].autoHideDuration,undefined);assert.equal(p.state.snacks[2].autoHideDuration,null);assert.equal(p.state.snacks[2].progress,68);assert.equal(p.state.snacks[2].anchorOrigin.vertical,'top');for(const id of ['one','two','three'])p.handleEnteredSnack({},true,id);p.enqueueSnackbar('four',{key:'four'});assert.equal(p.state.queue.length,1);assert.equal(p.state.snacks[0].open,true);assert.equal(p.state.snacks[1].open,false);assert.deepEqual(calls,[['maxsnack','two']]);p.handleExitedSnack({},'two');assert.deepEqual(Array.from(p.state.snacks,s=>s.id),['one','three','four']);p.closeSnackbar('one');assert.equal(p.state.snacks[0].open,false);assert.equal(p.state.snacks[1].open,true);
 const q=provider({maxSnack:5});assert.equal(q.maxSnack,5);const explicit=()=>null;q.enqueueSnackbar('custom',{key:0,content:explicit,transitionDuration:17,autoHideDuration:250});assert.equal(q.state.snacks[0].content,explicit);assert.equal(q.state.snacks[0].transitionDuration,17);assert.equal(q.state.snacks[0].id,0);
});
test('P08.0B existing auto-hide timer pauses for pointer, focus and window blur without replacing caller handlers',()=>{
 let seq=0;const timers=new Map(),events=new Map(),cleanup=[],calls=[];const mockReact={...react,useRef:v=>({current:v}),useEffect:f=>{const c=f();if(typeof c==='function')cleanup.push(c);}};const S=load(legacy+'SnackbarItem/Snackbar.tsx',{react:mockReact,clsx,'../utils/useEventCallback':f=>f,'../utils/styles':{ComponentClasses:{Snackbar:'Snackbar'}}},{setTimeout:(fn,delay)=>{timers.set(++seq,{fn,delay});return seq;},clearTimeout:id=>timers.delete(id),window:{addEventListener:(n,f)=>events.set(n,f),removeEventListener:n=>events.delete(n)}}).default;
 const e=S({open:true,id:'a',autoHideDuration:5000,children:jsx('div'),SnackbarProps:{onMouseEnter:()=>calls.push('mouse'),onFocus:()=>calls.push('focus')},onClose:(...args)=>calls.push(args)},null);assert.equal([...timers.values()][0].delay,5000);e.props.onMouseEnter({});assert.equal(timers.size,0);e.props.onFocus({});e.props.onMouseLeave({});assert.equal(timers.size,0);events.get('blur')();e.props.onBlur({currentTarget:{contains:()=>false},relatedTarget:null});assert.equal(timers.size,0);events.get('focus')();assert.equal([...timers.values()][0].delay,2500);[...timers.values()][0].fn();assert.deepEqual(calls,['mouse','focus',[null,'timeout','a']]);cleanup.forEach(f=>f());assert.equal(timers.size,0);assert.equal(events.size,0);
});
test('P08.0B actual Slide adapter uses shared entry/exit timings and reduced motion; lifecycle callbacks remain intact',()=>{
 const trans=legacy+'transitions/';const util=load(trans+'utils.ts');const getProps=load(trans+'getTransitionProps.ts').default;const create=load(trans+'createTransition.ts',{'./utils':util}).default;
 for(const reduced of [false,true]){const calls=[];const R={...react,useRef:v=>({current:v}),useEffect:()=>{}};const Slide=load(trans+'Slide/Slide.tsx',{react:R,'@nex/theme-system':{...motion,useNexReducedMotion:()=>reduced},'../Transition':'Transition','../useForkRef':()=>()=>{},'../getTransitionProps':getProps,'../createTransition':create,'../utils':util}).default;
  const t=Slide({children:jsx('div'),in:true,direction:'left',timeout:merge.defaults.transitionDuration,onEnter:()=>calls.push('enter'),onExit:()=>calls.push('exit'),onExited:()=>calls.push('exited')},null).props;const n={style:{},classList:{contains:c=>c==='nex-fluid-snackbar'},scrollTop:0};t.onEnter(n,true);assert.equal(n.style.transform,reduced?'none':'translate3d(22px, 10px, 0) scale(.98)');t.onEntering(n);assert.equal(n.style.opacity,'1');assert.match(n.style.transition,new RegExp(reduced?'0ms':'380ms'));t.onExit(n);assert.equal(n.style.opacity,'0');assert.match(n.style.transition,new RegExp(reduced?'0ms':'220ms'));t.onExited(n);assert.deepEqual(calls,['enter','exit','exited']);assert.equal(reduced?t.timeout:t.timeout.enter,reduced?0:380);
 }
 const reduce=styles['@media (prefers-reduced-motion: reduce)'];assert.equal(reduce['.nex-fluid-snackbar:after'].animation,'none !important');assert.doesNotMatch(styles['.nex-fluid-snackbar:after'].animation,/infinite|forwards/);assert.match(read(legacy+'transitions/Collapse/Collapse.tsx'),/getFunctionalMotionSpec\("spatial", reduced\)/);assert.match(read(legacy+'SnackbarItem/SnackbarItem.tsx'),/setCollapsed\(false\)/);
});
test('P08.0B explicit default report keeps legacy title, relative timestamp and keyed close in shared renderer',()=>{
 const calls=[];const R=load(legacy+'ReportComplete.tsx',{react,'@nex/fd-ui':{FDSnackbar:FD},'./useSnackbar':()=>({closeSnackbar:id=>calls.push(id)}),'date-fns':{formatDistanceToNow:(d,o)=>{assert.equal(d,42);assert.equal(o.locale,'it');return '2 minuti';}},'date-fns/locale':{it:'it'}}).default;
 const e=R({...baseProps,date:42,type:'success',title:'Report pronto'},null);assert.equal(e.type,FD);assert.equal(e.props.tone,'success');assert.equal(e.props.title,'Report pronto');assert.equal(e.props.metadata,'2 minuti fa');e.props.onDismiss();assert.deepEqual(calls,['a']);assert.equal(R({...baseProps,date:42},null).props.title,'Nex Dashboard');
});
let muiPath;try{muiPath=require.resolve('@mui/material/GlobalStyles');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('P08.0B real React and MUI serialize the shared notification primitive, semantic selectors and reduced-motion CSS',{skip:!muiPath&&'MUI not installed in this runtime'},()=>{
 const React=require('react'),{renderToString}=require('react-dom/server'),GlobalStyles=require(muiPath).default;
 const RealFD=load(fd,{react:React,clsx:require('clsx')}).default;
 const markup=renderToString(React.createElement(React.Fragment,null,React.createElement(GlobalStyles,{styles}),React.createElement(RealFD,{tone:'error',title:'NEX AI',message:'Errore',progress:68,onDismiss:()=>{}})));
 for(const x of ['nex-fluid-snackbar','data-tone="error"','role="alert"','NEX AI','Errore','value="68"','Chiudi notifica','nex-snack-passage','prefers-reduced-motion: reduce','--nex-color-danger-soft'])assert.ok(markup.includes(x),x);
});
