'use client';
import {useRef,type ReactNode} from 'react';
import {cardRanking,type CardColour} from '../lib/cards';
import type {Game,League,Player} from '../lib/league';
const fields=[['yellowHome','Yellow Card','home','yellow'],['redHome','Red Card','home','red'],['yellowAway','Yellow Card','away','yellow'],['redAway','Red Card','away','red']] as const;
export function CardPicker({label,colour,value,onChange}:{label:string;colour:CardColour;value:number;onChange:(n:number)=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 function choose(n:number){onChange(n);dialog.current?.close()}
 return <div className={'card-field '+colour}><span className="setup-label">{label}</span><button type="button" className="score-trigger" aria-haspopup="dialog" onClick={()=>dialog.current?.showModal()}><span className={'discipline-card '+colour}/><strong>{value}</strong></button><dialog ref={dialog} className="edit-dialog card-popup" aria-label={label} onCancel={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();if(e.target===e.currentTarget)dialog.current?.close()}}><section><div className="dialog-heading"><h2>{label}</h2><button type="button" aria-label="Tutup pilihan kad" onClick={()=>dialog.current?.close()}>×</button></div><div className="card-number-grid">{Array.from({length:10},(_,i)=>i+1).map(n=><button type="button" key={n} aria-pressed={value===n} className={value===n?'selected':''} onClick={()=>choose(n)}>{n}</button>)}</div><button type="button" className="score-clear" onClick={()=>choose(0)}>Kosongkan · 0 kad</button></section></dialog></div>
}
export function MatchCards({game,player,editable=false,onChange}:{game:Game;player:(id:string)=>Player|undefined;editable?:boolean;onChange?:(game:Game)=>void}){
 return <div className="match-card-fields">{fields.map(([key,label,side,colour])=>{const name=player(game[side])?.ign||side;return editable?<CardPicker key={key} label={label+' · '+name} colour={colour} value={game[key]||0} onChange={n=>onChange?.({...game,[key]:n})}/>:<div className="card-readonly" key={key}><span className={'discipline-card '+colour}/><span>{label} · {name}</span><strong>{game[key]||0}</strong></div>})}</div>
}
export function CardStats({data,colour,identity}:{data:League;colour:CardColour;identity:(p:Player)=>ReactNode}){
 const rows=cardRanking(data,colour);
 return <section className="panel stats-panel"><div className="section-heading"><h2><span className={'discipline-card '+colour}/>{colour==='yellow'?'Yellow Card':'Red Card'}</h2><span className="pill">{data.season}</span></div>{rows.length?rows.map(row=><div className="ranking-row" key={row.player.id}><span className={row.rank===1?'rank first':'rank'}>{row.rank}</span><div className="stat-player">{identity(row.player)}</div><b>{row.count}</b></div>):<p className="empty">Belum ada {colour==='yellow'?'kad kuning':'kad merah'} direkodkan dalam perlawanan yang selesai.</p>}<p className="help">Jumlah kad daripada perlawanan yang selesai. Jumlah tertinggi di atas; jumlah sama berkongsi kedudukan.</p></section>
}
