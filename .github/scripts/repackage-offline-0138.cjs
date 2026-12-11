'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const asar=require('../../tools/node_modules/@electron/asar');
const version='0.1.38';
const project=path.resolve('project');
const app=path.resolve('payload/resources/app.asar');
const extracted=path.resolve('asar-source');
const write=(filename,data)=>fs.writeFileSync(filename,JSON.stringify(data,null,2)+'\n');

(async()=>{
 asar.extractAll(app,extracted);
 const metadata=path.join(extracted,'package.json');
 const installed=JSON.parse(fs.readFileSync(metadata,'utf8'));
 assert.equal(installed.version,'0.1.37');
 installed.version=version;
 write(metadata,installed);
 const rebuilt=path.resolve('app-0138.asar');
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
    deleteAppDataOnUninstall:false,artifactName:'StorArmor-Offline-Setup-0.1.38-x64.exe'}
  }
 });
})().catch(error=>{console.error(error);process.exitCode=1;});
