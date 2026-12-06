// Apenas referências de reserva e rascunhos; credenciais continuam no cookie HttpOnly.
export const checkoutStorage={
  async get(key:string){return typeof localStorage==='undefined'?null:localStorage.getItem(key);},
  async set(key:string,value:string){if(typeof localStorage==='undefined')throw new Error('Armazenamento indisponível.');localStorage.setItem(key,value);},
};
