import { routes } from './contracts';
export function operationOptions(id:string,value:unknown,params?:Record<string,string>,query=false,key?:string){
  const route=routes.find(item=>item.id===id);
  if(!route)throw new Error('Operação indisponível.');
  return {params,body:!query&&route.body?value:undefined,query:query?value as Record<string,unknown>:undefined,key};
}
