'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const asar=require('../../tools/node_modules/@electron/asar');
const version='0.1.39';
const project=path.resolve('project');
const app=path.resolve('payload/resources/app.asar');
const extracted=path.resolve('asar-source');
const write=(filename,data)=>fs.writeFileSync(filename,JSON.stringify(data,null,2)+'\n');

(async()=>{
 const root=path.resolve('payload/resources/runtime/server');
 const manifestPath=path.join(root,'offline-runtime-manifest.json');
 const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 for(const name of ['staff-operational-document-repository.js','payment-receipt-recorded-payment.js']){
  const relative='server/cloud/'+name;
  const bytes=fs.readFileSync(path.resolve('.github/offline-0139',name));
  const entry={path:relative,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
  const index=manifest.files.findIndex(file=>file.path===relative);
  if(index===-1)manifest.files.push(entry);
  else manifest.files[index]={...manifest.files[index],...entry};
  fs.writeFileSync(path.join(root,relative),bytes);
  require('node:child_process').execFileSync(process.execPath,['--check',path.join(root,relative)]);
 }
 manifest.files.sort((a,b)=>a.path.localeCompare(b.path));
 write(manifestPath,manifest);
 for(const entry of manifest.files){
  const bytes=fs.readFileSync(path.join(root,entry.path));
  assert.equal(bytes.length,entry.bytes,entry.path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256,entry.path);
 }
 asar.extractAll(app,extracted);
 const metadata=path.join(extracted,'package.json');
 const installed=JSON.parse(fs.readFileSync(metadata,'utf8'));
 assert.equal(installed.version,'0.1.37');
 installed.version=version;
 write(metadata,installed);
 const rebuilt=path.resolve('app-0139.asar');
 await asar.createPackage(extracted,rebuilt);
 assert.equal(JSON.parse(asar.extractFile(rebuilt,'package.json')).version,version);
 fs.renameSync(rebuilt,app);
 fs.copyFileSync(path.join(extracted,'electron/assets/storvaultos-logo.ico'),path.join(project,'icon.ico'));
 write(path.join(project,'package.json'),{
  name:'storvaultos-public-offline',version,private:true,description:'StorArmor Offline for Windows',
  author:'StorArmor',main:'electron/offline/main.js',
  build:{
   appId:'com.storvaultos.public.offline',productName:'StorArmor Offline',
   electronVersion:'44.9.3',npmRebuild:false,compression:'normal',
   directories:{output:path.resolve('out')},
   win:{icon:'icon.ico',requestedExecutionLevel:'asInvoker',signExecutable:false,forceCodeSigning:false},
   nsis:{oneClick:false,perMachine:false,allowElevation:false,allowToChangeInstallationDirectory:true,
    createDesktopShortcut:true,createStartMenuShortcut:true,shortcutName:'StorArmor Offline',
    deleteAppDataOnUninstall:false,artifactName:'StorArmor-Offline-Setup-0.1.39-x64.exe'}
  }
 });
})().catch(error=>{console.error(error);process.exitCode=1;});
