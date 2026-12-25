import { DatabaseSync } from 'node:sqlite';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { mkdirSync,readFileSync } from 'node:fs';
const dir=process.env.FALKENFURT_DATA||join(homedir(),'.falkenfurt');
mkdirSync(dir,{recursive:true,mode:0o700});
const db=new DatabaseSync(join(dir,'worlds.sqlite'));
db.exec('PRAGMA journal_mode=WAL');
if(!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='duels'").get()){
  db.exec(readFileSync(new URL('./drizzle/0000_duels.sql',import.meta.url),'utf8'));
}
class Statement{
  constructor(query){this.query=db.prepare(query);this.params=[]}
  bind(...params){this.params=params;return this}
  first(){return this.query.get(...this.params)}
  run(){return {meta:this.query.run(...this.params)}}
}
export const env={DB:{
  prepare(sql){return new Statement(sql)},
  batch(statements){
    db.exec('BEGIN IMMEDIATE');
    try{const changes=statements.map(stmt=>stmt.run());db.exec('COMMIT');return changes}
    catch(e){db.exec('ROLLBACK');throw e}
  }
}};
