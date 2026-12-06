const {contextBridge,ipcRenderer}=require('electron');
const invoke=(name,...args)=>ipcRenderer.invoke('silan:'+name,...args);
contextBridge.exposeInMainWorld('dakiPlan',Object.freeze({state:()=>invoke('state'),signIn:()=>invoke('sign-in'),cancelSignIn:()=>invoke('cancel-sign-in'),models:()=>invoke('models'),disconnect:()=>invoke('disconnect'),usage:()=>invoke('usage'),cancel:()=>invoke('cancel'),ask:(model,input)=>invoke('ask',model,input)}));
