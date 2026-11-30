const caracas=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Caracas',year:'numeric',month:'2-digit',day:'2-digit'});
export const day=()=>caracas.format();
export const month=()=>day().slice(0,7);
export const migrate=trades=>trades.filter(t=>t?.date&&Number.isFinite(t.amount)).map(t=>({
  id:t.id,asset:'Registro anterior',opened:t.date,closed:t.date,
  pnl:(t.type==='loss'?-1:1)*t.amount/100,legacy:true,
}));
export function stats(trades){
  const closed=trades.filter(t=>Number.isFinite(t.pnl)).slice().sort((a,b)=>(a.closed||a.opened).localeCompare(b.closed||b.opened));
  const assets=Object.create(null),strategies=Object.create(null),emotions=Object.create(null),days=Object.create(null);
  const add=(group,key,cents)=>{
    if(!key)return;
    group[key]??={count:0,pnl:0};
    group[key].count++;
    group[key].pnl=(Math.round(group[key].pnl*100)+cents)/100;
  };
  let pnl=0,peak=0,drawdown=0,wins=0,loss=0,gain=0,winStreak=0,lossStreak=0,run=0;
  const curve=closed.map(t=>{
    const cents=Math.round(t.pnl*100);
    pnl+=cents;peak=Math.max(peak,pnl);drawdown=Math.max(drawdown,peak-pnl);
    if(cents>0){wins++;gain+=cents;run=Math.max(0,run)+1;winStreak=Math.max(winStreak,run);}
    else if(cents<0){loss-=cents;run=Math.min(0,run)-1;lossStreak=Math.max(lossStreak,-run);}
    else run=0;
    add(assets,t.asset,cents);add(strategies,t.strategy,cents);add(emotions,t.emotion,cents);add(days,(t.closed||t.opened).slice(0,10),cents);
    return pnl/100;
  });
  const ratios=trades.filter(t=>Number(t.entry)>0&&Number(t.stop)>0&&Number(t.target)>0&&Number(t.stop)!==Number(t.entry)).map(t=>Math.abs((t.target-t.entry)/(t.entry-t.stop)));
  return {pnl:closed.length?pnl/100:null,winRate:closed.length?wins/closed.length*100:null,factor:loss?gain/loss:null,total:trades.length,closed:closed.length,curve,
    drawdown:closed.length?drawdown/100:null,winStreak:closed.length?winStreak:null,lossStreak:closed.length?lossStreak:null,rr:ratios.length?ratios.reduce((a,b)=>a+b,0)/ratios.length:null,assets,strategies,emotions,days};
}
