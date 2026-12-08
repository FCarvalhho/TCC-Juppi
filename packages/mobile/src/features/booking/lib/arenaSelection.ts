export function arenaSelection(value:string,timeZone='America/Sao_Paulo'){
 const instant=new Date(value);
 if(!Number.isFinite(instant.getTime()))return null;
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(instant);
 const part=(type:string)=>parts.find(item=>item.type===type)?.value??'';
 return {date:['year','month','day'].map(part).join('-'),time:['hour','minute'].map(part).join(':')};
}
