export async function optionalData<T>(load:()=>Promise<T>, fallback:T):Promise<T>{
 try{return await load();}catch(error){if(error&&typeof error==='object'&&'status' in error&&error.status===401)throw error;return fallback;}
}
export const pagedOperations:Record<string,string>={catalog:'arenas_1',reservas:'minhas',arenaBookings:'daArena',adminOwners:'proprietarios',adminArenas:'arenas_2',adminModalities:'listar_1',arenaModalities:'listar',beneficios:'beneficios',ratings:'daArena_1',courtRatings:'daQuadra'};
export async function nextPageAvailable(load:()=>Promise<unknown>):Promise<boolean|null>{
 try{const rows=await load();if(!Array.isArray(rows))return null;return rows.length>0;}catch(error){if(error&&typeof error==='object'&&'status' in error&&error.status===401)throw error;return null;}
}
