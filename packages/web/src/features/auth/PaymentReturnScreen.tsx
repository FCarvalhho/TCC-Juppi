export function PaymentReturnScreen(){
 const checkout=new URLSearchParams(window.location.search).get('checkout')??'';
 const valid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(checkout);
 let destination='';
 try{
  const base=new URL((import.meta.env.VITE_MOBILE_APP_URL as string|undefined)||'juppi://');
  if(['https:','http:','juppi:'].includes(base.protocol)){
   base.pathname=base.pathname.replace(/\/$/,'')+'/pagamento/retorno';base.search='';base.hash='';base.searchParams.set('checkout',checkout);destination=base.toString();
  }
 }catch{/* Exibe orientação se o endereço do aplicativo não estiver configurado. */}
 return <main className="login-layout">
  <section className="login-story"><a className="brand" href="/"><img src="/juppi.png" alt=""/><span>juppi<span className="brand-dot">.</span></span></a><div><span className="eyebrow light">SEU PRÓXIMO JOGO</span><h1>Acompanhe<br/>sua reserva.</h1><p>A confirmação do pagamento será consultada no aplicativo Juppi.</p></div><p className="login-footer">Feito para quem vive o esporte.</p></section>
  <section className="login-form-wrap"><div className="login-form athlete-entry"><span className="eyebrow">RETORNO DO PAGAMENTO</span><h2>Continue no aplicativo.</h2>
   {!valid?<p className="alert error" role="alert">Referência de pagamento inválida. Abra Minhas reservas no aplicativo.</p>:<><p className="muted">Abra o Juppi e entre na conta que iniciou a reserva. Vamos consultar o resultado do pagamento.</p>{destination?<a className="button primary full" href={destination}>Acompanhar minha reserva</a>:<p className="alert error" role="alert">Abra o aplicativo Juppi e acesse Minhas reservas.</p>}<p className="athlete-entry-note">O retorno do Asaas, por si só, não confirma o pagamento. Acompanhe o status no aplicativo.</p></>}
  </div></section>
 </main>;
}
