// Modo nuvem: só age fora de localhost (GitHub Pages). Login com e-mail e senha (Supabase Auth) e leitura do
// estado publicado pelo notebook. A chave abaixo é a publicável (pública por desenho); o acesso real é decidido
// pela RLS da tabela `estado` (só e-mails em `membros`). Sem innerHTML e sem supabase-js.
(function(){
const h=location.hostname;
if(!h||h==="localhost"||h==="127.0.0.1"||h==="[::1]")return;
const API="https://ktspzitkgozcuchciqkw.supabase.co",KEY="sb_publishable_wV3laK9ux3zYY_14AYxP0A_oTQhi6vB",CH="ark_sessao";
const cab=t=>Object.assign({apikey:KEY,"Content-Type":"application/json"},t?{Authorization:"Bearer "+t}:{});
const sessao=()=>{try{return JSON.parse(localStorage.getItem(CH))}catch(e){return null}};
const guardar=s=>s?localStorage.setItem(CH,JSON.stringify(s)):localStorage.removeItem(CH);

const css=(el,s)=>{el.style.cssText=s;return el};
const el=(tag,s,txt)=>{const e=css(document.createElement(tag),s);if(txt)e.textContent=txt;return e};
const tela=el("div","position:fixed;inset:0;z-index:9999;background:#000;color:#e6e8eb;font:16px/1.5 Saira,system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center");
const titulo=el("b","font-size:28px;letter-spacing:.12em","ARK");
const msg=el("p","margin:0;color:#9aa0a9;min-height:1.5em");
const form=el("form","display:flex;flex-direction:column;gap:10px;width:min(320px,100%)");
const email=el("input","font:inherit;color:inherit;background:#15171a;border:1px solid #2c3036;border-radius:6px;padding:10px 12px");
email.type="email";email.required=true;email.placeholder="seu e-mail";email.autocomplete="email";email.setAttribute("aria-label","E-mail");
const senha=el("input",email.style.cssText);
senha.type="password";senha.required=true;senha.placeholder="senha";senha.autocomplete="current-password";senha.setAttribute("aria-label","Senha");
const entrar=el("button","font:inherit;color:#000;background:#e6e8eb;border:0;border-radius:6px;padding:10px 12px;cursor:pointer","Entrar");
entrar.type="submit";
form.append(email,senha,entrar);tela.append(titulo,form,msg);
const sair=el("button","position:fixed;right:10px;bottom:10px;z-index:9998;font:inherit;font-size:12px;color:#9aa0a9;background:none;border:0;cursor:pointer;display:none","Sair");
sair.onclick=()=>{guardar(null);location.reload()};
document.body.append(tela,sair);

function mostrar(texto,comForm){msg.textContent=texto||"";form.style.display=comForm?"flex":"none";tela.style.display="flex";sair.style.display=comForm?"none":""}

form.onsubmit=async ev=>{
  ev.preventDefault();entrar.disabled=true;msg.textContent="";
  try{
    const r=await fetch(API+"/auth/v1/token?grant_type=password",{method:"POST",headers:cab(),body:JSON.stringify({email:email.value.trim(),password:senha.value})});
    if(r.ok){const j=await r.json();guardar({t:j.access_token,r:j.refresh_token});senha.value="";mostrar("Carregando…",false);carregar()}
    else msg.textContent="E-mail ou senha incorretos.";  // não ecoa a resposta
  }catch(e){msg.textContent="Sem conexão. Tente de novo."}
  entrar.disabled=false;
};

async function renovar(s){
  if(!s.r)return false;
  try{
    const r=await fetch(API+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:cab(),body:JSON.stringify({refresh_token:s.r})});
    if(!r.ok)return false;
    const j=await r.json();guardar({t:j.access_token,r:j.refresh_token});return true;
  }catch(e){return false}
}

const nota=el("div","position:fixed;left:10px;bottom:10px;z-index:9998;font-size:12px;color:#9aa0a9");
document.body.append(nota);
function avisar(t){const q=document.getElementById("s-quando");  // index: onde o app já avisa dado velho
  if(q){q.textContent=t||q.textContent;nota.textContent=""}else nota.textContent=t||""}

let ocupado=false;  // o refresh token rotaciona: duas recargas ao mesmo tempo invalidariam uma à outra
async function carregar(jaRenovou){
  if(ocupado&&!jaRenovou)return;
  ocupado=true;
  try{await buscar(jaRenovou)}finally{ocupado=false}
}
async function buscar(jaRenovou){
  const s=sessao();
  if(!s||!s.t){mostrar(null,true);return}
  let r;
  try{r=await fetch(API+"/rest/v1/estado?id=eq.1&select=conteudo,atualizado_utc",{headers:cab(s.t)})}
  catch(e){avisar("Dados desatualizados: nuvem sem resposta");return}
  if(r.status===401){
    if(!jaRenovou&&await renovar(s))return buscar(true);
    guardar(null);mostrar(null,true);return;
  }
  if(!r.ok){avisar("Dados desatualizados: nuvem sem resposta");return}
  const l=await r.json();
  if(!l.length){mostrar("Seu acesso ainda não foi liberado.",false);return}
  tela.style.display="none";sair.style.display="";
  window.ESTADO=l[0].conteudo;
  try{E=window.ESTADO}catch(e){}  // `let E` do script principal
  if(typeof tudo==="function")tudo();
  const idade=(Date.now()-Date.parse(l[0].atualizado_utc))/60000;
  avisar(idade>15?"Dados desatualizados: o notebook está parado há "+Math.round(idade)+" min":"");
}

mostrar(sessao()?"Carregando…":null,!sessao());
carregar();
setInterval(()=>{if(!document.hidden)carregar()},60000);
})();
