import type {State,Point} from './core';
export type Saved={id:string,at:number,state:State,view?:Point&{scale:number}};
let db:Promise<IDBDatabase>|undefined;
function open(){
  return db??=new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('falkenfurt-worlds',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('realms',{keyPath:'id'});
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}
export async function list(){
  const connection=await open();
  return new Promise<Saved[]>((resolve,reject)=>{
    const read=connection.transaction('realms','readonly').objectStore('realms').getAll();
    read.onerror=()=>reject(read.error);
    read.onsuccess=()=>resolve((read.result as Saved[]).sort((a,b)=>b.at-a.at));
  });
}
export async function persist(save:Saved){
  const tx=(await open()).transaction('realms','readwrite');
  const done=new Promise<void>((resolve,reject)=>{
    tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);
  });
  tx.objectStore('realms').put(save);
  await done;
}
