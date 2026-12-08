import {api} from './api';
export async function allPages<T extends {id?:string|number}>(operation:string,params?:Record<string,string>,filters:Record<string,unknown>={}):Promise<T[]>{
 const rows:T[]=[];const seen=new Set<string>();
 for(let pagina=0;pagina<1000;pagina++){
  const batch=await api.call<T[]>(operation,{params,query:{...filters,pagina}});
  if(!Array.isArray(batch))throw new Error('A lista recebida é inválida.');
  if(!batch.length)return rows;
  const marker=JSON.stringify(batch.map(item=>item.id));
  if(seen.has(marker))throw new Error('Não foi possível carregar todas as páginas. Tente novamente.');
  seen.add(marker);rows.push(...batch);
 }
 throw new Error('A lista é muito extensa. Refine a consulta.');
}
