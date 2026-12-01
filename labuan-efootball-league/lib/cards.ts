import {allGames,type League} from './league';
export type CardColour='yellow'|'red';
export function cardRanking(data:League,colour:CardColour){
 const totals=new Map(data.players.map(p=>[p.id,0]));
 for(const game of allGames(data)){
  if(game.status!=='completed')continue;
  totals.set(game.home,(totals.get(game.home)||0)+(colour==='yellow'?game.yellowHome||0:game.redHome||0));
  totals.set(game.away,(totals.get(game.away)||0)+(colour==='yellow'?game.yellowAway||0:game.redAway||0));
 }
 let previous=-1,rank=0;
 return data.players.map(player=>({player,count:totals.get(player.id)||0})).filter(row=>row.count>0).sort((a,b)=>b.count-a.count||a.player.ign.localeCompare(b.player.ign)).map((row,index)=>{if(row.count!==previous)rank=index+1;previous=row.count;return {...row,rank}});
}
