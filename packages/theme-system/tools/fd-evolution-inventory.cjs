// P05.0: static census, never a proof of runtime reachability.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const rel = p => path.relative(root,p).split(path.sep).join('/');
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const walk = p => fs.readdirSync(p,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(e => {
    const f=path.join(p,e.name); return e.isDirectory() ? walk(f) : /\.(tsx?|jsx?)$/.test(e.name) && !e.name.endsWith('.d.ts') ? [f] : [];
});
const fdRoot=path.join(root,'packages/fd-ui/src');
const entry=path.join(fdRoot,'index.ts');
const parse=p=>ts.createSourceFile(p,fs.readFileSync(p,'utf8'),ts.ScriptTarget.Latest,true);
const components={};
for(const node of parse(entry).statements){
    if(!ts.isExportDeclaration(node)||node.isTypeOnly||!node.exportClause||!ts.isNamedExports(node.exportClause)||!node.moduleSpecifier)continue;
    for(const e of node.exportClause.elements){
        if(e.isTypeOnly)continue;
        const source=path.resolve(fdRoot,node.moduleSpecifier.text+'.tsx');
        const name=e.name.text;
        if (fs.existsSync(source) && (e.propertyName?.text === 'default' || name === 'ContextMenu' || name === 'FDSkeletonSwitch')) {
            components[name]={source:rel(source), files:[], namedImportFiles:0, jsxSites:0, explicitProps:{}, spreadSites:0};
        }
    }
}
const legacy=path.join(root,'apps/nex-legacy/src');
const corpus=walk(legacy); const consumers=[]; const diagnostics=[]; const nonNamed=[];const otherImports=new Map();const localFdLike=[];
for(const file of corpus){
    const ast=parse(file), names=new Map(), namespaces=new Set(), bindings=new Set();
    if(ast.parseDiagnostics.length)diagnostics.push({file:rel(file),count:ast.parseDiagnostics.length});
    if(/^FD[A-Z].*\.(tsx?|jsx?)$/.test(path.basename(file)))localFdLike.push(rel(file));
    for(const n of ast.statements){
        if(!ts.isImportDeclaration(n)||!ts.isStringLiteral(n.moduleSpecifier)||n.moduleSpecifier.text!=='@nex/fd-ui'||!n.importClause||n.importClause.isTypeOnly)continue;
        const c=n.importClause; if(c.name)nonNamed.push({file:rel(file),kind:'default'});
        if(c.namedBindings&&ts.isNamespaceImport(c.namedBindings)){namespaces.add(c.namedBindings.name.text);nonNamed.push({file:rel(file),kind:'namespace'});}
        if(c.namedBindings&&ts.isNamedImports(c.namedBindings))for(const e of c.namedBindings.elements){if(e.isTypeOnly)continue;const imported=(e.propertyName||e.name).text;names.set(e.name.text,imported);bindings.add(imported);}
    }
    const counts={};
    function visit(n){
        if(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n)){
            const tag=n.tagName; let imported;
            if(ts.isIdentifier(tag))imported=names.get(tag.text);
            else if(ts.isPropertyAccessExpression(tag)&&ts.isIdentifier(tag.expression)&&namespaces.has(tag.expression.text))imported=tag.name.text;
            if(imported){
                counts[imported]=(counts[imported]||0)+1;bindings.add(imported);
                const component=components[imported];
                if(component){
                    let spread=false;
                    for(const prop of n.attributes.properties){
                        if(ts.isJsxSpreadAttribute(prop)){spread=true;continue;}
                        if(ts.isJsxAttribute(prop)){
                            const name=prop.name.getText(ast);
                            component.explicitProps[name]=(component.explicitProps[name]||0)+1;
                        }
                    }
                    if(spread)component.spreadSites++;
                }
            }
        }
        if(ts.isExportDeclaration(n)&&n.moduleSpecifier&&ts.isStringLiteral(n.moduleSpecifier)&&n.moduleSpecifier.text==='@nex/fd-ui')nonNamed.push({file:rel(file),kind:'re-export'});
        if(ts.isCallExpression(n)&&n.arguments.length&&ts.isStringLiteral(n.arguments[0])&&n.arguments[0].text==='@nex/fd-ui'&&(n.expression.kind===ts.SyntaxKind.ImportKeyword||n.expression.getText(ast)==='require'))nonNamed.push({file:rel(file),kind:'dynamic/require'});
        ts.forEachChild(n,visit);
    } visit(ast);
    if(bindings.size||namespaces.size){consumers.push({file:rel(file),imports:[...bindings].sort(),jsxSites:counts});}
    for(const name of bindings){if(components[name]){components[name].files.push(rel(file));components[name].namedImportFiles++;components[name].jsxSites+=counts[name]||0;}else otherImports.set(name,(otherImports.get(name)||0)+1);}
}
const sources=Object.fromEntries(walk(fdRoot).map(p=>[rel(p),hash(p)]));
const themeSources=Object.fromEntries(walk(path.join(root,'packages/theme-system/src')).map(p=>[rel(p),hash(p)]));
const output={schema:1,scope:'Legacy src + FD UI/theme-system source snapshots; static direct imports and lexical JSX tags only',counts:{legacySources:corpus.length,consumerFiles:consumers.length,jsxSites:Object.values(components).reduce((a,b)=>a+b.jsxSites,0),fdSources:Object.keys(sources).length},components,otherImports:Object.fromEntries(otherImports),nonNamed,parseDiagnostics:diagnostics,localFdLike,consumers,sourceSha256:{...sources,...themeSources},legacySourceSha256:Object.fromEntries(corpus.map(p=>[rel(p),hash(p)]))};
process.stdout.write(JSON.stringify(output,null,2)+'\n');
