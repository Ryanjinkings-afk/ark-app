// Projeto Shadow: área de defesa, escondida. Abre e fecha com sete toques na marca (DEC-065).
// O segredo é brincadeira, não proteção: o código é público e a área só mostra dado público.
const DEFESA="ark.defesa",DEF_DADOS="ark.defesa.dados";
const temDefesa=()=>{try{return localStorage.getItem(DEFESA)==="1"}catch(e){return false}};
// nomes como aparecem nos contratos; a fonte também acha as subsidiárias de quem casa com o nome
const EMPRESAS_DEF=[
  ["LMT","Lockheed Martin","caças F-35 e mísseis",["LOCKHEED MARTIN"]],["RTX","RTX (Raytheon)","mísseis, radares e motores",["RAYTHEON","RTX CORPORATION","PRATT & WHITNEY","ROCKWELL COLLINS"]],
  ["GD","General Dynamics","submarinos e tanques",["GENERAL DYNAMICS","ELECTRIC BOAT","BATH IRON WORKS"]],["BA","Boeing","aviões e helicópteros",["BOEING"]],
  ["NOC","Northrop Grumman","bombardeiro B-21 e espaço",["NORTHROP GRUMMAN"]],["LHX","L3Harris","rádios, sensores e foguetes",["L3HARRIS","L3 TECHNOLOGIES","AEROJET ROCKETDYNE"]],
  ["PLTR","Palantir","programas que cruzam dados",["PALANTIR"]]];
const dia=t=>new Date(t).toISOString().slice(0,10),ddmmaa=d=>d.split("-").reverse().join("/");
// a Defesa publica cada contrato cerca de 90 dias depois: a janela de 12 meses termina nesse ponto
const janelaDef=agora=>({start_date:dia(agora-455*864e5),end_date:dia(agora-90*864e5)});
const bi=v=>"US$ "+(v>=1e9?(v/1e9).toLocaleString("pt-BR",{maximumFractionDigits:1})+" bi":Math.round(v/1e6).toLocaleString("pt-BR")+" mi");
const juntar=l=>{const m=new Map();l.forEach(x=>{if(Number.isFinite(x?.amount)&&typeof x.name==="string")m.set(x.name,(m.get(x.name)||0)+x.amount)});return [...m].sort((a,b)=>b[1]-a[1])};
async function gastos(per,agencia,nomes,limite){
  const r=await fetch("https://api.usaspending.gov/api/v2/search/spending_by_category/recipient/",{method:"POST",referrerPolicy:"no-referrer",headers:{"Content-Type":"application/json"},signal:AbortSignal.timeout(6e4),
    body:JSON.stringify({filters:{award_type_codes:["A","B","C","D"],time_period:[per],agencies:[agencia],...(nomes?{recipient_search_text:nomes}:{})},limit:limite})});
  if(!r.ok)throw 0;
  const l=(await r.json()).results;if(!Array.isArray(l))throw 0;
  return juntar(l);
}
const PENTAGONO={type:"awarding",tier:"toptier",name:"Department of Defense"},DARPA={type:"awarding",tier:"subtier",toptier_name:"Department of Defense",name:"Defense Advanced Research Projects Agency"};
let defDados=null,defIndo=null;
try{const d=JSON.parse(localStorage.getItem(DEF_DADOS));  // guardado torto não pode derrubar a tela: lê de novo
  if([d.ini,d.fim].every(x=>typeof x==="string")&&Object.values(d.valores).every(Number.isFinite)&&d.darpa.every(x=>Array.isArray(x)&&typeof x[0]==="string"&&Number.isFinite(x[1])))defDados=d}catch(e){}
// a fonte leva até 20 s e muda uma vez por dia: guarda a leitura completa por 24 h
function lerDefesa(){
  const per=janelaDef(agoraMs());
  if(defDados?.fim===per.end_date&&!defDados.falhas)return Promise.resolve(false);
  if(defIndo)return defIndo;
  const novo={ini:per.start_date,fim:per.end_date,valores:{},darpa:null,falhas:0},falhou=()=>{novo.falhas++};
  return defIndo=Promise.all([...EMPRESAS_DEF.map(([s,,,n])=>gastos(per,PENTAGONO,n,100).then(l=>{novo.valores[s]=l.reduce((t,x)=>t+x[1],0)}).catch(falhou)),gastos(per,DARPA,null,30).then(l=>{novo.darpa=l.slice(0,6)}).catch(falhou)])
    .then(()=>{if(novo.falhas&&defDados&&!defDados.falhas)return false;defDados=novo;try{if(!novo.falhas&&temDefesa())localStorage.setItem(DEF_DADOS,JSON.stringify(novo))}catch(e){}return true}).finally(()=>{defIndo=null});
}
let defTentou=0;
function defesa(){
  const el=$("ramo"),d=defDados,v=d?.valores||{},maior=Math.max(1,...Object.values(v)),total=Object.values(v).reduce((s,x)=>s+x,0),graf=(s,ch)=>verGrafico({simbolo:s},ch,"lk");
  el.replaceChildren();el.setAttribute("aria-labelledby","t-defesa");
  const linhaDef=(nome,faz,valor,larg,bt)=>h("li",null,null,h("b",null,nome),h("span","val",valor),h("small","sec",faz),bt||h("span"),larg==null?h("span"):barraDef(larg));
  el.append(h("h1",null,total&&EMPRESAS_DEF.every(([s])=>v[s]!=null)?bi(total)+" em contratos de defesa":"Projeto Shadow"),
    h("p","fonte",d?"Quanto o Pentágono contratou de cada empresa, de "+ddmmaa(d.ini)+" a "+ddmmaa(d.fim)+". Os contratos saem com 90 dias de atraso. Fonte: USAspending, governo dos EUA.":"Quanto o Pentágono contrata de cada empresa. Fonte: USAspending, governo dos EUA."));
  if(!d)el.append(h("p","sec",defTentou&&!defIndo?"A fonte não respondeu.":"Buscando os contratos. Pode levar 20 segundos."));
  const ord=[...EMPRESAS_DEF].sort((a,b)=>(v[b[0]]||0)-(v[a[0]]||0));
  el.append(h("ul","def",null,...ord.map(([s,n,f])=>linhaDef(n,f,v[s]==null?(d?"não respondeu":""):bi(v[s]),v[s]==null?null:v[s]/maior,graf(s,"acoes_eua"))),
    linhaDef("Embraer","cargueiro militar KC-390 e montagem do caça Gripen","na B3",null,graf("EMBJ3","b3"))));
  if(d?.darpa?.length)el.append(h("h2","sep","Para quem a DARPA paga"),h("p","fonte","A agência que banca a tecnologia militar do futuro. A internet nasceu de uma rede dela."),
    h("ul","def",null,...d.darpa.map(([n,x])=>linhaDef(n.slice(0,60),"",bi(x),x/d.darpa[0][1]))));
  if(d?.falhas)el.append(h("p","nota","Parte dos contratos não carregou agora."));
  if(Date.now()-defTentou>6e4||defIndo){defTentou=defIndo?defTentou:Date.now();lerDefesa().then(novo=>{if(ativa==="defesa"&&(novo||!defDados))tudo()})}
}
const barraDef=p=>{const b=h("i");b.style.width=Math.max(1,Math.min(100,p*100))+"%";return b};
function trocarDefesa(){
  const abre=!temDefesa();
  try{abre?localStorage.setItem(DEFESA,"1"):[DEFESA,DEF_DADOS].forEach(k=>localStorage.removeItem(k))}catch(e){return}
  if(abre)trocarAba("defesa");else{if(ativa==="defesa")ativa="";tudo()}
}
