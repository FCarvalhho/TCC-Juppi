import type {DisponibilidadeResponse} from '../../live/contracts';

/** Mantém apenas inícios com cobertura contínua para toda a duração contratada. */
export function availableStarts(rows:DisponibilidadeResponse[],minutes:number){
 if(!Number.isFinite(minutes)||minutes<=0)return [];
 const intervals=rows.map(row=>({start:Date.parse(row.inicio??''),end:Date.parse(row.fim??'')})).filter(r=>Number.isFinite(r.start)&&Number.isFinite(r.end)&&r.end>r.start).sort((a,b)=>a.start-b.start);
 return rows.filter(row=>{
  const start=Date.parse(row.inicio??'');if(!Number.isFinite(start))return false;
  const end=start+minutes*60000;let covered=start;
  for(const interval of intervals){if(interval.end<=covered)continue;if(interval.start>covered)break;covered=interval.end;if(covered>=end)return true;}
  return false;
 });
}
