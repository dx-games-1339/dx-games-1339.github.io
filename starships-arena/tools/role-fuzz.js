#!/usr/bin/env node
/* Does the validator accept anything the engine cannot run? Random mutations of a playable role; every one that STS.mind.validateRole
   accepts has each goal, task and action forced to execute. Run it after adding an input, set, action or cancel rule:
   node tools/role-fuzz.js [seed] [mutations]     (2500 mutations take a few minutes at most; exit code 1 on a failure) */
'use strict';
const { load } = require('./load.js');
const STS = load(), M = STS.mind;
const base=STS.data, clone=o=>o===undefined?o:JSON.parse(JSON.stringify(o));
let seed=+process.argv[2]||1; const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647, pick=a=>a[Math.floor(rnd()*a.length)];
const roles=['scout','frontline','skirmisher','combatDetachment','supplyGenerator','supplyDelivery','combatScreening'];
const names=[].concat(...['inputs','sets','planners','cancels'].map(k=>Object.keys(M.catalogue[k])));
const junk=[undefined,null,true,false,0,1,-1,1.5,3,250,1e9,NaN,'','x','1','craft.odds','enemies','safeMarkers','hull','weaponGroup','marker','power','role','marker','on','off','default','needAlly','takePosition','constructor','__proto__',[],[[0,0]],[[1,1],[0,0]],{},{input:'craft.intelligence'},{component:'hull'},{window:30},{task:'fallBack'}];
function nodes(o,out){if(o&&typeof o==='object'){out.push(o);for(const v of Object.values(o))nodes(v,out);}return out;}
function mutate(d,gids,tids){
  const roots=[].concat(gids.map(g=>d.goals[g]),tids.map(t=>d.tasks[t]),[d.roles.custom]);
  const all=nodes(roots,[]); const n=pick(all), keys=Object.keys(n), r=rnd();
  const donor=pick(nodes([d.goals,d.tasks],[]));
  if(r<.18&&keys.length) delete n[pick(keys)];
  else if(r<.40&&keys.length) n[pick(keys)]=pick(junk);
  else if(r<.62){const s=all.filter(x=>x.input||x.query||x.type||x.candidates);const t=pick(s);if(t){const k=pick(['input','query','type','candidates','scaleBy','id'].filter(k=>k in t));if(k)t[k]=pick(names);}}
  else if(r<.80&&Object.keys(donor).length){const k=pick(Object.keys(donor)); if(Array.isArray(n)) n.push(clone(pick(Object.values(donor))??1)); else n[k]=clone(donor[k]);}
  else if(r<.90){const lists=all.filter(x=>Array.isArray(x)&&x.length&&x[0]&&x[0].kind);const a=pick(lists),b=pick(lists);if(a&&b)a.push(clone(pick(b)));}
  else {const p=pick(d.roleParams); if(rnd()<.5) delete p.byRole.custom; else p.byRole.custom=pick(junk);}
}
function make(){
  const d=clone(base.decisions), from=pick(roles), gids=d.roleGoals[from].slice(), tids=[...new Set(gids.flatMap(g=>d.goals[g].tasks))];
  d.roles.custom={id:'custom',name:'C',goals:gids.slice()}; d.roleGoals.custom=gids;
  for(const p of d.roleParams) if(from in p.byRole) p.byRole.custom=p.byRole[from];
  for(let i=1+Math.floor(rnd()*3);i>0;i--) mutate(d,gids,tids);
  return d;
}
function exercise(){
  const m=STS.data.maps.byId.open_space;
  const eqs=[['small_cannon','small_reactor','small_shield','battery'],['energy_converter','energy_converter','small_reactor'],[],['medium_cannon','small_cannon']];
  const specs=[0,1,2,3,4,5,6].map(i=>({team:i<4?0:1,x:i<4?1500+60*i:2200+60*i,y:1000+90*i}));
  const w=STS.sim.createWorld({mapId:'open_space',width:m.width,height:m.height,diagonal:Math.hypot(m.width,m.height),players:[{id:'p1',team:0},{id:'p2',team:1}],
    crafts:specs.map((s,i)=>({id:'c'+i,craftId:'c'+i,owner:s.team?'p2':'p1',team:s.team,hull:'firefly',equipment:eqs[i%4].filter(e=>STS.data.equipment[e]),config:{role:'custom'},x:s.x,y:s.y,heading:0}))},1,{autonomy:true});
  M.schema('custom'); STS.fleet.roleView({role:'custom'},'custom'); STS.fleet.roleWarnings({hull:'firefly',equipment:[],config:{role:'custom'}});
  if(!M.roleStatus('custom').ready) throw Error('passed validation but not ready');
  const num=x=>{if(!Number.isFinite(x))throw Error('score is not a number: '+x);};
  for(let round=0;round<3;round++){
    for(let i=0;i<40;i++) STS.sim.step(w);
    for(const c of w.crafts.filter(c=>c.mind)){
      if(c.condition==='destroyed')continue;
      M.addMarker(w,c,'takePosition',[c.x+50,c.y]); M.addMarker(w,c,'scoutedSafe',[c.x,c.y+80]); M.addMarker(w,c,'powerDraw',[c.x+90,c.y],{assignees:[c.id]});
      for(const gid of M.data().roleGoals.custom){
        const ctx=Object.assign(M.snapshot(w,c),{me:c});
        const gctx=Object.assign({},ctx,{keyBase:'g:'+gid+'/factors',collect:[]}); const g=M.defOf(c,'g',gid);
        num(M.evaluate(g.factors,gctx).total); ctx.goalTarget=gctx.bestObject||null;
        for(const tid of g.tasks){
          const def=Object.assign({id:tid},M.defOf(c,'t',tid));
          const groups=def.component==='weaponGroup'?M.groupsOf(c):[null];
          for(const gr of groups){
            const tctx=Object.assign(gr?M.groupContext(ctx,gr):Object.assign({},ctx),{keyBase:'t:'+tid+'/factors'});
            if(gr)M.prepareGroup(tctx,gr,def);
            num(M.evaluate(def.factors,tctx).total);
            const plan=M.lookup('planners',def.action.type).plan(def,tctx,w,()=>{}); plan.items.forEach(x=>num(x.score));
            if(plan.payload){ if(plan.payload.point)plan.payload.point.forEach(num);
              M.placeTask(w,c,def,gr?'weaponGroup:'+gr.id:def.component,plan.payload); }
          }
        }
      }
      M.think(w,c);
    }
    for(let i=0;i<200;i++) STS.sim.step(w); w.events.drain();
  }
}
let passed=0,rejected=0; const fails={};
for(let i=0;i<+(process.argv[3]||2500);i++){
  STS.data=base; const d=make(); let problems;
  try{problems=M.validateRole('custom',d);}catch(e){fails['VALIDATOR THREW '+e.stack.split('\n').slice(0,2).join(' ')]=d;continue;}
  if(problems.length){rejected++;continue;} passed++;
  STS.data=Object.freeze(Object.assign({},base,{decisions:d}));
  try{exercise();}catch(e){fails[e.message+' @ '+e.stack.split('\n').slice(1,4).map(x=>x.trim().replace(/.*sts[\\/]js[\\/]/,'')).join(' < ')]=d;}
}
console.log('passed',passed,'rejected',rejected,'failures',Object.keys(fails).length);
for(const k of Object.keys(fails).slice(0,15))console.log(' -',k);
process.exit(Object.keys(fails).length?1:0);
