type Reputation = {media?:number;quantidadeAvaliacoes?:number};
export async function managedReputation(published:boolean,load:()=>Promise<Reputation>){
 const unavailable={rating:0,reviewCount:0,reputationUnavailable:true};
 if(!published)return unavailable;
 try{const rep=await load();return {rating:rep.media??0,reviewCount:rep.quantidadeAvaliacoes??0,reputationUnavailable:false};}
 catch(error){if(error&&typeof error==='object'&&'status' in error&&error.status===401)throw error;return unavailable;}
}
