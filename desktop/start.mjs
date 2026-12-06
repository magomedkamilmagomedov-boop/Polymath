// Run from the cloned POLYMAT repository: node desktop/start.mjs
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,realpathSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const [major,minor]=process.versions.node.split('.').map(Number);
if(major<22||(major===22&&minor<12))throw Error('Install Node.js 22.12 or newer first.');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const dir=join(homedir(),'.polymat-tools','siwc-0a36fef');
const commit='0a36fefeb913055c8c7a1a29b63d82b96b2e841a';
const repo='https://github.com/openai/sign-in-with-chatgpt-devkit.git';
const run=(cmd,args,cwd,opts={})=>{const r=spawnSync(cmd,args,{cwd,stdio:'inherit',...opts});if(r.error||r.status!==0)throw Error('Failed: '+cmd);return r};
mkdirSync(dirname(dir),{recursive:true});
if(!existsSync(dir)){run('git',['clone','--no-checkout',repo,dir],dirname(dir));run('git',['checkout','--detach',commit],dir)}
const check=spawnSync('git',['rev-parse','HEAD'],{cwd:dir,encoding:'utf8'});
if(check.status!==0||check.stdout.trim()!==commit)throw Error('Unexpected SDK commit');
const dirty=spawnSync('git',['status','--porcelain','--untracked-files=no'],{cwd:dir,encoding:'utf8'});
if(dirty.status!==0||dirty.stdout.trim())throw Error('SDK tracked files modified');
const npm=process.platform==='win32'?'npm.cmd':'npm';
run(npm,['ci'],dir,{shell:process.platform==='win32'});run(npm,['run','build','-w','@siwc/local'],dir,{shell:process.platform==='win32'});
const sdk=realpathSync(join(dir,'packages','local','dist','index.js'));
const require=createRequire(join(dir,'examples','paste-perfect','package.json'));
const electron=require('electron');
const env={...process.env,POLYMAT_SIWC_SDK:sdk};for(const k of ['NODE_OPTIONS','NODE_PATH','ELECTRON_RUN_AS_NODE','ELECTRON_ENABLE_LOGGING','ELECTRON_ENABLE_STACK_DUMPING'])delete env[k];
run(electron,[join(root,'desktop','main.mjs')],root,{env});
