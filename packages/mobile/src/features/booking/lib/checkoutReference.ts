export function checkoutReference(input:string):string{
 const value=input.trim();
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 if(uuid.test(value))return value.toLowerCase();
 try{
  const url=new URL(value);
  const id=url.searchParams.get('checkout')??'';
  if(['https:','http:','juppi:'].includes(url.protocol)&&uuid.test(id))return id.toLowerCase();
 }catch{/* A entrada também pode ser uma referência sem URL. */}
 throw new Error('Informe a referência do pagamento Juppi ou o link de retorno que contém checkout=.');
}
