// Waits until no classroom is in the middle of a game, then deploys.
// "Quiet" means: no room has a running turn timer, and no room changed
// (rev) during the whole quiet window.
import {execFileSync} from 'node:child_process';

const QUIET_MINUTES=Number(process.env.QUIET_MINUTES||10);
const CHECK_SECONDS=60;
const GIVE_UP_HOURS=Number(process.env.GIVE_UP_HOURS||5);
const DATABASE='settlement-atlas-classroom';

function wrangler(args){
  return execFileSync('npx',['--yes','wrangler@4.173.1',...args],{encoding:'utf8',stdio:['ignore','pipe','inherit']});
}

function snapshot(){
  const now=Date.now();
  const out=wrangler(['d1','execute',DATABASE,'--remote','--json','--command',
    `SELECT code,rev,CASE WHEN json_extract(body,'$.deadline')>${now} THEN 1 ELSE 0 END AS timer FROM rooms WHERE expires>${now}`]);
  const rows=JSON.parse(out)[0].results;
  return {
    timers:rows.filter(row=>row.timer).map(row=>row.code),
    revs:new Map(rows.map(row=>[row.code,row.rev]))
  };
}

function changedRooms(before,after){
  const codes=[];
  for(const [code,rev] of after.revs)if(before.revs.get(code)!==rev)codes.push(code);
  return codes;
}

const sleep=ms=>new Promise(done=>setTimeout(done,ms));
const giveUpAt=Date.now()+GIVE_UP_HOURS*3600e3;
let quietSince=null,last=null;

while(true){
  if(Date.now()>giveUpAt){console.log(`Still busy after ${GIVE_UP_HOURS}h. Not deploying; run the workflow again later.`);process.exit(1);}
  const current=snapshot();
  const changed=last?changedRooms(last,current):[];
  const busy=current.timers.length||changed.length;
  const time=new Date().toISOString().slice(11,16);
  if(busy){
    quietSince=null;
    console.log(`${time} UTC busy: timers [${current.timers.join(', ')}] changed [${changed.join(', ')}]`);
  }else{
    quietSince??=Date.now();
    const quiet=Math.floor((Date.now()-quietSince)/60e3);
    console.log(`${time} UTC quiet for ${quiet}/${QUIET_MINUTES} min`);
    if(quiet>=QUIET_MINUTES)break;
  }
  last=current;
  await sleep(CHECK_SECONDS*1000);
}

const sha=process.env.GITHUB_SHA||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
console.log(`Classrooms quiet. Deploying ${sha}.`);
execFileSync('node',['build.mjs'],{stdio:'inherit'});
execFileSync('npx',['--yes','wrangler@4.173.1','deploy','--message',`GitHub ${sha}`],{stdio:'inherit'});
