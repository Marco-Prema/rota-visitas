'use strict';
{
/* =================================================================
   Your Body · vendas, estoque e rota
   Dados: localStorage (funciona sem internet) + Supabase (esquema "rota")
   ================================================================= */
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const un=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const LS={get(k,d){try{const v=localStorage.getItem('rv_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('rv_'+k,JSON.stringify(v))}catch(e){}}};
// WhatsApp: no Android dá para escolher o app (comum ou Business) pelo pacote; no iPhone e no computador abre o wa.me.
const ANDROID=/android/i.test(navigator.userAgent),WA_PKG={wa:'com.whatsapp',w4b:'com.whatsapp.w4b'};
function waUrl(num,txt){const n=String(num||'').replace(/\D/g,''),q=txt?encodeURIComponent(txt):'',web=`https://wa.me/${n}${q?`?text=${q}`:''}`,app=LS.get('waapp','');
  if(!ANDROID||!WA_PKG[app])return web;
  return `intent://send/?phone=${n}${q?`&text=${q}`:''}#Intent;scheme=whatsapp;package=${WA_PKG[app]};S.browser_fallback_url=${encodeURIComponent(web)};end`}
const DAY=864e5;
const isoOf=d=>{const x=new Date(d);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,10)};
const today=()=>isoOf(new Date());
const addDays=(iso,n)=>{const d=new Date((iso||today())+'T12:00:00');d.setDate(d.getDate()+(+n||0));return isoOf(d)};
const dmy=iso=>iso?String(iso).slice(0,10).split('-').reverse().join('/'):'';
const dm=iso=>iso?dmy(iso).slice(0,5):'';
const brl=n=>(+n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const dec=n=>(+n||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const num=s=>{s=String(s??'').trim().replace(/[R$\s]/g,'');if(!s)return 0;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const n=parseFloat(s);return isFinite(n)?n:0};
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const r2=n=>Math.round((+n||0)*100)/100;
const daysTo=iso=>Math.round((new Date(iso+'T12:00:00')-new Date(today()+'T12:00:00'))/DAY);
const normW=v=>{let d=String(v||'').replace(/\D/g,'');if(!d)return'';if(!d.startsWith('55')&&(d.length===10||d.length===11))d='55'+d;return d};
const first=s=>String(s||'').trim().split(/\s+/)[0]||'';
function copy(t,okEl,okMsg){const fb=()=>{if(okEl)okEl.textContent='Não consegui copiar aqui. Selecione o texto e copie.'};try{navigator.clipboard.writeText(t).then(()=>{if(okEl)okEl.textContent=okMsg||'Copiado.'},fb)}catch(e){fb()}}
function twoStep(btn,label){if(btn.dataset.armed!=='1'){btn.dataset.armed='1';btn.dataset.orig=btn.textContent;btn.textContent=label;setTimeout(()=>{if(btn.isConnected&&btn.dataset.armed==='1'){btn.dataset.armed='';btn.textContent=btn.dataset.orig}},5000);return false}btn.dataset.armed='';return true}

/* ---------- ícones ---------- */
const IC={
inicio:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
rota:'<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5"/>',
pedidos:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
entregas:'<path d="M2 6h11v10H2zM13 10h4l4 4v2h-8z"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
clientes:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
estoque:'<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
receber:'<rect x="2" y="6" width="20" height="13" rx="2"/><circle cx="12" cy="12.5" r="3"/><path d="M6 9.5v6M18 9.5v6"/>',
produtos:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.5"/>',
automax:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
conta:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
mais:'<circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
const VIEWS=[['inicio','Início'],['rota','Rota'],['pedidos','Pedidos'],['entregas','Entregas'],['clientes','Clientes'],['estoque','Estoque'],['receber','A receber'],['produtos','Produtos'],['automax','Automax'],['conta','Conta']];
const TITLE=Object.fromEntries(VIEWS);
const TABS=['inicio','rota','pedidos','clientes'];
let view='inicio';

/* =================================================================
   DADOS
   ================================================================= */
const COLS=['produtos','pedidos','movs'];
let db=LS.get('db',{});for(const c of COLS)db[c]=db[c]||{};
let dirty=new Set(LS.get('dirty',[]));
let cursor=LS.get('cur','');
const persist=()=>{LS.set('db',db);LS.set('dirty',[...dirty])};
function put(col,doc){doc.upd=Date.now();db[col][doc.id]=doc;dirty.add(col+':'+doc.id);persist();queueSync();renderAllViews()}
function delDoc(col,id){const d=db[col][id];if(d)put(col,{...d,del:true})}
const live=col=>Object.values(db[col]).filter(d=>!d.del);
const prod=id=>db.produtos[id];
const prodName=id=>(prod(id)||{}).nome||'Produto removido';

let clients=LS.get('clients',{});
const DEFTPL='Olá, {nome}! Aqui é o Marco, da Your Body. Passando para saber como está o estoque: precisa fazer algum pedido?';
let tpl=LS.get('tpl',DEFTPL),every=+LS.get('every',15);
const saveCli=()=>{LS.set('clients',clients);queueSync();renderAllViews()};
const cliOf=id=>clients[id];
const cliName=p=>(cliOf(p.cli)||{}).emp||p.cliNome||'Cliente';

/* ---------- catálogo 2026 (tabela de preços da Your Body) ---------- */
const CATALOGO=[
['Mistura para Pão Brioche','Kippys Natural','215 g',14.90,'7890040602721'],
['Mistura para Pão Australiano','Kippys Natural','270 g',14.90,'7890040601151'],
['Mistura para Pão Multigrãos','Kippys Natural','270 g',14.90,'7890040601175'],
['Mistura para Pizza','Kippys Natural','370 g',16.90,'7890040601182'],
['Mix de Farinhas Especial','Kippys Natural','500 g',16.90,'7890040601199'],
['Mistura para Bolo de Cenoura','Kippys Natural','270 g',14.90,'7890040602677'],
['Paçoca Power+','Paçoca+','85 g',4.90,'7758935236997']];

/* =================================================================
   CÁLCULOS
   ================================================================= */
const itensTotal=p=>(p.itens||[]).reduce((s,i)=>s+i.q*i.p,0);
const priceIn=(p,pid)=>((p.itens||[]).find(i=>i.prod===pid)||{}).p||0;
function acertado(p,pid){let v=0,d=0;for(const a of p.acertos||[]){const x=(a.itens||{})[pid];if(x){v+=+x.v||0;d+=+x.d||0}}return{v,d}}
function emMaos(p){if(p.tipo!=='consig'||p.status!=='entregue')return[];return(p.itens||[]).map(i=>{const a=acertado(p,i.prod);return{prod:i.prod,q:i.q-a.v-a.d,p:i.p}}).filter(x=>x.q>0)}
function fat(p){
  if(p.del||p.status==='cancelado'||p.status==='orcamento')return 0;
  if(p.tipo==='venda')return r2(Math.max(0,itensTotal(p)-(+p.desc||0)+(+p.frete||0)));
  return r2((p.acertos||[]).reduce((s,a)=>s+acertoVal(p,a),0));
}
const acertoVal=(p,a)=>Object.entries(a.itens||{}).reduce((t,[k,x])=>t+(+x.v||0)*priceIn(p,k),0);
const pago=p=>r2((p.pags||[]).reduce((s,x)=>s+(+x.valor||0),0));
const saldo=p=>r2(fat(p)-pago(p));
function vencOf(p){if(p.tipo==='venda')return p.venc||p.data;const a=(p.acertos||[]).filter(a=>acertoVal(p,a)>0);return a.length?a[a.length-1].venc||a[a.length-1].data:''}
function payState(p){
  const f=fat(p),s=saldo(p);
  if(p.status==='cancelado')return{k:'info',t:'Cancelado'};
  if(p.status==='orcamento')return{k:'info',t:'Orçamento'};
  if(f<=0)return{k:'info',t:p.tipo==='consig'?'Sem acerto ainda':'Sem valor'};
  if(s<=0.004)return{k:'pago',t:'Pago'};
  const v=vencOf(p);if(v&&daysTo(v)<0)return{k:'vencido',t:'Vencido'};
  return pago(p)>0?{k:'parcial',t:'Pago em parte'}:{k:'aberto',t:'Em aberto'};
}
const STATUS={orcamento:'Orçamento',confirmado:'Confirmado',entregue:'Entregue',cancelado:'Cancelado'};
const TIPO={venda:'Venda',consig:'Consignado'};
function stock(){
  const S={};const g=id=>S[id]||(S[id]={fis:0,res:0,cons:0});
  for(const p of live('produtos'))g(p.id);
  for(const m of live('movs'))g(m.prod).fis+=+m.q||0;
  for(const p of live('pedidos')){
    if(p.status==='confirmado')for(const i of p.itens||[])g(i.prod).res+=i.q;
    if(p.status==='entregue')for(const i of p.itens||[]){g(i.prod).fis-=i.q;if(p.tipo==='consig'){const a=acertado(p,i.prod);g(i.prod).cons+=i.q-a.v-a.d;g(i.prod).fis+=a.d}}
  }
  for(const k in S)S[k].disp=S[k].fis-S[k].res;
  return S;
}
function nfPend(p){
  if(p.del||p.status==='cancelado'||p.status==='orcamento')return[];
  const has=(t,ref)=>(p.nfs||[]).some(n=>n.tipo===t&&(n.ref||'')===(ref||''));
  const out=[];
  if(p.tipo==='venda'){if(!has('venda',''))out.push({tipo:'venda',ref:'',t:'NF de venda'})}
  else{if(!has('remessa',''))out.push({tipo:'remessa',ref:'',t:'NF de remessa em consignação'});
    for(const a of p.acertos||[])if(acertoVal(p,a)>0&&!has('venda',a.id))out.push({tipo:'venda',ref:a.id,t:`NF de venda do acerto de ${dmy(a.data)}`})}
  return out;
}
const finPend=p=>fat(p)>0&&!(p.ax&&p.ax.lanc>=fat(p)-0.004);
const nextNum=()=>live('pedidos').concat(Object.values(db.pedidos)).reduce((m,p)=>Math.max(m,+p.num||0),0)+1;
function cliStats(id){let s=0,c=0;for(const p of live('pedidos'))if(p.cli===id){s+=Math.max(0,saldo(p));for(const x of emMaos(p))c+=x.q*x.p}return{saldo:r2(s),cons:r2(c)}}

/* =================================================================
   SINCRONIZAÇÃO (Supabase)
   ================================================================= */
const CFG=window.RV_CFG||{},SB_URL=(u=>{try{return u?new URL(u).origin:''}catch(e){return''}})((CFG.supabaseUrl||'').trim()),SB_KEY=(CFG.supabaseKey||'').trim();
let sb=null,sbUser=null,syncing=false,syncAgain=false,syncT=0,lastSync=0,syncErr='',noTable=false,sbOff=false;
let synced=LS.get('csync',{}),cfgUpd=+LS.get('cfgupd',0);
const js=o=>JSON.stringify(o);
function queueSync(){if(!sbUser)return;clearTimeout(syncT);syncT=setTimeout(sync,800)}
function pill(){
  const p=$('syncpill'),t=p.querySelector('span');p.className='sync';
  if(!SB_URL||!SB_KEY||sbOff){p.classList.add('off');t.textContent='Só neste aparelho';return}
  if(!sbUser){p.classList.add('off');t.textContent='Entrar';return}
  if(syncing){t.textContent='Atualizando…';return}
  if(syncErr||noTable){p.classList.add('err');t.textContent='Sem sincronizar';return}
  t.textContent='Online'+(lastSync?' · '+new Date(lastSync).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'');
}
function acctUI(){
  pill();
  const noCfg=!SB_URL||!SB_KEY||sbOff;
  $('acNoCfg').classList.toggle('hide',!noCfg);
  $('acForm').classList.toggle('hide',noCfg||!!sbUser);$('acOn').classList.toggle('hide',noCfg||!sbUser);
  if(noCfg){$('acMsg').textContent='';return}
  if(sbUser){$('acWho').textContent='Conectado: '+(sbUser.email||'');
    $('acMsg').textContent=syncing?'Atualizando…':noTable?'Clientes estão online. Para pedidos, produtos e estoque ficarem online, falta rodar o SQL novo (supabase_sistema.sql) no Supabase. Até lá eles ficam salvos neste aparelho.':syncErr?syncErr:lastSync?'Tudo atualizado às '+new Date(lastSync).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'.':''}
  renderInicio();
}
async function sbInit(){
  if(!SB_URL||!SB_KEY)return acctUI();
  try{const m=window.supabase||await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    sb=m.createClient(SB_URL,SB_KEY,{db:{schema:(CFG.schema||'rota')},auth:{persistSession:true,autoRefreshToken:true,storageKey:'rv_sb'}})}
  catch(e){sbOff=true;return acctUI()}
  try{const {data}=await sb.auth.getSession();sbUser=data&&data.session?data.session.user:null}catch(e){}
  sb.auth.onAuthStateChange((ev,ses)=>{const u=ses?ses.user:null;const ch=(u&&u.id)!==(sbUser&&sbUser.id);sbUser=u;acctUI();if(u&&ch)sync()});
  acctUI();if(sbUser)sync();
}
async function sync(){
  if(!sb||!sbUser)return;
  if(syncing){syncAgain=true;return}
  syncing=true;syncErr='';acctUI();
  try{await syncClients();await syncData();lastSync=Date.now()}
  catch(e){syncErr='Não consegui atualizar online agora. Está tudo salvo neste aparelho e eu tento de novo quando você voltar ao app.'+((e&&(e.message||e.code))?' (detalhe: '+String(e.message||e.code).slice(0,160)+')':'');console.warn(e)}
  syncing=false;acctUI();renderAllViews();if(syncAgain){syncAgain=false;sync()}
}
async function syncClients(){
  const TB='rota_clientes';
  const {data:rows,error}=await sb.from(TB).select('id,data');if(error)throw error;
  const R={};for(const r of rows||[])R[r.id]=r.data;
  const up=[],del=[];const rc=R._cfg;delete R._cfg;
  // Chave do Google com data própria (gkeyUpd): vence a mais nova, independente do texto e da frequência.
  const gUpd=()=>+LS.get('gkeyupd',0)||(LS.get('gkey','')?1:0),rgUpd=rc?(+rc.gkeyUpd||(rc.gkey?1:0)):0;
  if(rc&&rgUpd>gUpd()){LS.set('gkey',String(rc.gkey||''));LS.set('gkeyupd',rgUpd);gLoad=null;renderGKey()}
  let pushCfg=!rc||cfgUpd>(+rc.upd||0);
  if(rc&&(+rc.upd||0)>cfgUpd){tpl=rc.tpl||DEFTPL;every=+rc.every||15;cfgUpd=+rc.upd;LS.set('tpl',tpl);LS.set('every',every);$('tpl').value=tpl;$('every').value=String(every)}
  if(gUpd()>rgUpd)pushCfg=true;
  if(pushCfg)up.push({id:'_cfg',data:{tpl,every,gkey:LS.get('gkey',''),gkeyUpd:gUpd(),upd:cfgUpd}});
  for(const id in R){const L=clients[id],S=synced[id],r=R[id];
    if(!L){if(S)del.push(id);else clients[id]=r;continue}
    const lj=js(L),rj=js(r);if(lj===rj)continue;
    if(lj===S)clients[id]=r;else if(rj===S)up.push({id,data:L});else if((r.upd||0)>(L.upd||0))clients[id]=r;else up.push({id,data:L});
  }
  for(const id of Object.keys(clients))if(!(id in R)){if(synced[id])delete clients[id];else up.push({id,data:clients[id]})}
  if(up.length){const {error}=await sb.from(TB).upsert(up.map(x=>({user_id:sbUser.id,id:x.id,data:x.data,updated_at:new Date().toISOString()})),{onConflict:'user_id,id'});if(error)throw error}
  if(del.length){const {error}=await sb.from(TB).delete().in('id',del);if(error)throw error}
  synced={};for(const id in clients)synced[id]=js(clients[id]);
  LS.set('csync',synced);LS.set('clients',clients);LS.set('cfgupd',cfgUpd);
}
const missingTable=e=>e&&(e.code==='PGRST205'||e.code==='42P01'||/could not find the table|does not exist/i.test(e.message||''));
async function syncData(){
  const T='dados';
  const keys=[...dirty];
  for(let i=0;i<keys.length;i+=200){
    const chunk=keys.slice(i,i+200).map(k=>{const j=k.indexOf(':'),col=k.slice(0,j),id=k.slice(j+1),d=db[col]&&db[col][id];return d?{k,col,id,d,upd:d.upd}:null}).filter(Boolean);
    if(!chunk.length)continue;
    const {error}=await sb.from(T).upsert(chunk.map(x=>({user_id:sbUser.id,col:x.col,id:x.id,data:x.d})),{onConflict:'user_id,col,id'});
    if(error){if(missingTable(error)){noTable=true;return}throw error}
    for(const x of chunk)if(db[x.col][x.id]&&db[x.col][x.id].upd===x.upd)dirty.delete(x.k);
  }
  const since=cursor?new Date(new Date(cursor).getTime()-120000).toISOString():'1970-01-01T00:00:00Z';
  let from=0,maxU=cursor;
  for(;;){
    const {data,error}=await sb.from(T).select('col,id,data,updated_at').gt('updated_at',since).order('updated_at',{ascending:true}).range(from,from+999);
    if(error){if(missingTable(error)){noTable=true;return}throw error}
    for(const r of data||[]){
      if(!COLS.includes(r.col))continue;
      const L=db[r.col][r.id],k=r.col+':'+r.id,ru=(r.data&&r.data.upd)||0;
      if(!L||ru>(L.upd||0)){if(!(dirty.has(k)&&L&&(L.upd||0)>=ru))db[r.col][r.id]=r.data}
      if(!maxU||r.updated_at>maxU)maxU=r.updated_at;
    }
    if(!data||data.length<1000)break;from+=1000;
  }
  noTable=false;cursor=maxU||'';LS.set('cur',cursor);persist();
}

/* =================================================================
   NAVEGAÇÃO
   ================================================================= */
function renderNav(){
  const b=badges();
  const bd=k=>b[k]?`<span class="badge" aria-label="${b[k]} pendentes">${b[k]}</span>`:'';
  $('side').innerHTML=VIEWS.map(([k,t],i)=>`${i===4||i===8?'<hr>':''}<a href="#${k}" ${k===view?'aria-current="page"':''}>${svg(k)}<span>${t}</span>${bd(k)}</a>`).join('');
  const more=!TABS.includes(view),mb=VIEWS.filter(([k])=>!TABS.includes(k)).reduce((s,[k])=>s+(b[k]||0),0);
  $('tabs').innerHTML=TABS.map(k=>`<a href="#${k}" ${k===view?'aria-current="page"':''}>${svg(k)}<span>${TITLE[k]}</span>${b[k]?`<span class="badge">${b[k]}</span>`:''}</a>`).join('')+
   `<button type="button" id="moreb" ${more?'aria-current="page"':''} aria-haspopup="true">${svg('mais')}<span>${more?TITLE[view]:'Mais'}</span>${mb?`<span class="badge">${mb}</span>`:''}</button>`;
  $('sheetin').innerHTML=VIEWS.filter(([k])=>!TABS.includes(k)).map(([k,t])=>`<a href="#${k}">${svg(k)}<span>${t}</span>${bd(k)}</a>`).join('');
}
function badges(){
  const b={};const P=live('pedidos');
  b.entregas=P.filter(p=>p.status==='confirmado'&&p.entPrev&&daysTo(p.entPrev)<=0).length;
  b.receber=P.filter(p=>payState(p).k==='vencido').length;
  b.clientes=Object.values(clients).filter(c=>left(c)<=0).length;
  const S=stock();b.estoque=live('produtos').filter(x=>x.ativo!==false&&(+x.min||0)>0&&S[x.id].disp<+x.min).length;
  b.automax=P.reduce((s,p)=>s+nfPend(p).length+(finPend(p)?1:0),0);
  return b;
}
function go(){
  let h=location.hash.replace(/^#\/?/,'');
  if(h==='clientes'||h==='buscar')h='clientes';
  if(!TITLE[h])h='inicio';
  view=h;$('sheet').classList.add('hide');
  for(const [k] of VIEWS)$('v-'+k).classList.toggle('on',k===view);
  $('title').textContent=TITLE[view];document.title=TITLE[view]+' · Your Body';
  renderNav();renderView(view);
  if(view==='rota'&&route)setTimeout(()=>drawMap(route.ids.map(id=>byId[id]).filter(Boolean)),0);
  scrollTo(0,0);
}
function renderView(v){if(v==='conta'){renderGKey();const w=$('waApp');if(w)w.value=LS.get('waapp','')}({inicio:renderInicio,pedidos:renderPedidos,entregas:renderEntregas,clientes:renderClients,estoque:renderEstoque,receber:renderReceber,produtos:renderProdutos,automax:renderAutomax,conta:acctUI,rota:()=>{}}[v]||(()=>{}))()}
function renderAllViews(){renderNav();renderView(view);if(!$('m').classList.contains('hide')&&mState&&mState.refresh)mState.refresh()}

/* =================================================================
   INÍCIO
   ================================================================= */
function renderInicio(){
  if(view!=='inicio')return;
  const P=live('pedidos'),S=stock(),mon=today().slice(0,7);
  let rec=0,venc=0,nv=0;for(const p of P){const s=saldo(p);if(s>0){rec+=s;if(payState(p).k==='vencido'){venc+=s;nv++}}}
  const ent=P.filter(p=>p.status==='confirmado'),entH=ent.filter(p=>p.entPrev&&daysTo(p.entPrev)<=0).length;
  let cons=0;const ccli=new Set();for(const p of P)for(const x of emMaos(p)){cons+=x.q*x.p;ccli.add(p.cli)}
  let mes=0;for(const p of P){if(p.status==='cancelado'||p.status==='orcamento')continue;if(p.tipo==='venda'&&(p.data||'').startsWith(mon))mes+=fat(p);if(p.tipo==='consig')for(const a of p.acertos||[])if((a.data||'').startsWith(mon))mes+=acertoVal(p,a)}
  const low=live('produtos').filter(x=>x.ativo!==false&&(+x.min||0)>0&&S[x.id].disp<+x.min).length;
  const ax=badges().automax,due=Object.values(clients).filter(c=>left(c)<=0).length;
  const K=(href,label,val,sub,alert)=>`<a class="kpi ${alert?'alert':''}" href="${href}"><span>${label}</span><strong>${val}</strong><small>${sub}</small></a>`;
  $('kpis').innerHTML=K('#receber','A receber',brl(rec),venc?`<span class="late">${brl(venc)} vencido (${nv})</span>`:'nada vencido',venc>0)+
    K('#entregas','Entregas pendentes',ent.length,entH?`<span class="late">${entH} para hoje ou atrasadas</span>`:'nenhuma para hoje',entH>0)+
    K('#estoque','Em consignação',brl(cons),ccli.size?`em ${ccli.size} ${ccli.size===1?'cliente':'clientes'}`:'nada nos clientes')+
    K('#pedidos','Vendido no mês',brl(mes),'vendas e acertos de '+new Date().toLocaleDateString('pt-BR',{month:'long'}))+
    K('#estoque','Estoque baixo',low,low?'produtos abaixo do mínimo':'tudo acima do mínimo',low>0)+
    K('#automax','Pendências no Automax',ax,ax?'notas e lançamentos':'nada pendente',ax>0)+
    K('#clientes','Mensagens de estoque',due,due?'clientes no dia de mandar':'nenhuma hoje',due>0);
  const lb=$('loginbanner');
  if(SB_URL&&SB_KEY&&!sbOff&&!sbUser){lb.classList.remove('hide');lb.innerHTML='Os dados estão só neste aparelho. <a href="#conta">Entre na sua conta</a> para ver tudo igual no celular e no computador.'}
  else if(sbUser&&noTable){lb.classList.remove('hide');lb.innerHTML='Pedidos, produtos e estoque ainda não estão online: falta rodar o SQL novo no Supabase (supabase_sistema.sql). Até lá ficam salvos neste aparelho.'}
  else lb.classList.add('hide');
  const db_=$('duebanner');db_.classList.toggle('hide',!due);db_.innerHTML=due?`<span>${due===1?'1 cliente está':due+' clientes estão'} no dia da mensagem de estoque.</span><a href="#clientes">Ver clientes</a>`:'';
  const ents=ent.filter(p=>p.entPrev&&daysTo(p.entPrev)<=1).sort((a,b)=>(a.entPrev||'').localeCompare(b.entPrev||''));
  $('inEnt').innerHTML=`<h2>Entregas de hoje e amanhã</h2>`+(ents.length?`<ul class="list">${ents.map(pedLine).join('')}</ul>`:'<p class="empty">Nenhuma entrega marcada para hoje ou amanhã.</p>');
  const recs=P.filter(p=>saldo(p)>0&&vencOf(p)&&daysTo(vencOf(p))<=3).sort((a,b)=>vencOf(a).localeCompare(vencOf(b))).slice(0,8);
  $('inRec').innerHTML=`<h2>Pagamentos vencidos ou vencendo</h2>`+(recs.length?`<ul class="list">${recs.map(pedLine).join('')}</ul>`:'<p class="empty">Nenhum pagamento vencido ou vencendo nos próximos 3 dias.</p>');
}
function pedLine(p){
  const ps=payState(p),f=fat(p),s=saldo(p);
  const itens=(p.itens||[]).map(i=>`${i.q} ${prodName(i.prod)}`).join(', ');
  const ent=p.status==='confirmado'&&p.entPrev?` · entrega ${daysTo(p.entPrev)<0?`<span class="late">atrasada (${dm(p.entPrev)})</span>`:daysTo(p.entPrev)===0?'<b>hoje</b>':dm(p.entPrev)}`:'';
  const v=vencOf(p);const vt=s>0&&v?` · vence ${daysTo(v)<0?`<span class="late">${dm(v)}</span>`:dm(v)}`:'';
  return `<li><div class="lh"><div><div class="nm">${esc(cliName(p))}</div>
<div class="meta">#${p.num} · ${TIPO[p.tipo]} · ${dmy(p.data)} · <b>${STATUS[p.status]}</b>${ent}</div></div>
<div class="v">${brl(p.tipo==='consig'&&!f?itensTotal(p):f)}${p.tipo==='consig'&&!f?'<div class="meta">enviado</div>':''}</div></div>
<div class="meta" style="margin-top:4px"><span class="pill p-${ps.k}">${ps.t}</span>${s>0&&pago(p)>0?`falta ${brl(s)}`:''}${vt}</div>
<div class="meta">${esc(itens)}</div>
<div class="acts"><button data-a="verPed" data-id="${esc(p.id)}" class="main">Abrir</button></div></li>`;
}

/* =================================================================
   PEDIDOS — lista
   ================================================================= */
let pedF='abertos';
const PEDF=[['abertos','Em andamento'],['receber','A receber'],['consig','Consignados'],['todos','Todos'],['orc','Orçamentos']];
function renderPedidos(){
  if(view!=='pedidos')return;
  $('pedf').innerHTML=PEDF.map(([k,t])=>`<button class="chip" data-pf-f="${k}" aria-pressed="${pedF===k}">${t}</button>`).join('');
  const q=un($('pedq').value.trim());
  let L=live('pedidos');
  if(pedF==='abertos')L=L.filter(p=>p.status==='confirmado'||(p.status==='entregue'&&(saldo(p)>0||emMaos(p).length)));
  if(pedF==='receber')L=L.filter(p=>saldo(p)>0);
  if(pedF==='consig')L=L.filter(p=>p.tipo==='consig'&&p.status!=='cancelado');
  if(pedF==='orc')L=L.filter(p=>p.status==='orcamento');
  if(q)L=L.filter(p=>un(cliName(p)+' '+p.num+' #'+p.num).includes(q));
  L.sort((a,b)=>(b.data||'').localeCompare(a.data||'')||b.num-a.num);
  $('pedlist').innerHTML=L.length?L.slice(0,200).map(pedLine).join(''):`<li class="empty">${live('pedidos').length?'Nenhum pedido neste filtro.':'Nenhum pedido ainda. Toque em Novo pedido para começar.'}</li>`;
}

/* =================================================================
   DIÁLOGO GENÉRICO
   ================================================================= */
let mState=null;
function openM(html,state){mState=state||{};$('mbox').innerHTML=html;$('m').classList.remove('hide');const f=$('mbox').querySelector('[autofocus],input,select,button');if(f&&!state.noFocus)f.focus()}
function closeM(){$('m').classList.add('hide');$('mbox').innerHTML='';mState=null}
const mHead=t=>`<div class="lh"><h3 id="mt">${t}</h3><button type="button" class="sm" data-a="closeM" aria-label="Fechar">Fechar</button></div>`;

/* =================================================================
   PEDIDO — formulário
   ================================================================= */
let pf=null;
const FORMAS=['Pix','Boleto','Dinheiro','Cartão','Depósito','Transferência','A combinar'];
const CONDS=[['0','À vista'],['7','7 dias'],['14','14 dias'],['21','21 dias'],['28','28 dias'],['30','30 dias'],['45','45 dias'],['60','60 dias'],['data','Escolher data']];
function novoPedido(cliId){
  const c=cliId?cliOf(cliId):null;
  pf={id:null,num:nextNum(),cli:cliId||'',tipo:c&&c.tipo==='consig'?'consig':'venda',data:today(),itens:[],desc:'',frete:'',forma:'Pix',cond:c&&c.prazo?String(c.prazo):'0',venc:'',prazo:c&&c.prazo?String(c.prazo):'15',entTipo:'entregar',entPrev:today(),status:'confirmado',obs:'',warn:false};
  openPedForm();
}
function editPedido(id){
  const p=db.pedidos[id];if(!p)return;
  pf={...JSON.parse(JSON.stringify(p)),desc:p.desc?dec(p.desc):'',frete:p.frete?dec(p.frete):'',warn:false};
  pf.itens=pf.itens.map(i=>({...i,p:dec(i.p)}));
  openPedForm();
}
function cliOptions(sel){
  const L=Object.values(clients).sort((a,b)=>a.emp.localeCompare(b.emp,'pt'));
  return `<option value="">Escolha o cliente</option>`+L.map(c=>`<option value="${esc(c.id)}" ${c.id===sel?'selected':''}>${esc(c.emp)}</option>`).join('');
}
function prodOptions(sel){
  const L=live('produtos').filter(x=>x.ativo!==false||x.id===sel).sort((a,b)=>a.nome.localeCompare(b.nome,'pt'));
  return `<option value="">Escolha o produto</option>`+L.map(x=>`<option value="${esc(x.id)}" ${x.id===sel?'selected':''}>${esc(x.nome)}${x.peso?' '+esc(x.peso):''}</option>`).join('');
}
function openPedForm(){
  const P=live('produtos');
  const html=`<form id="pform" novalidate>${mHead(pf.id?`Editar pedido #${pf.num}`:`Novo pedido #${pf.num}`)}
<label>Cliente<div style="display:flex;gap:6px"><select data-pf="cli" id="pfCli" required>${cliOptions(pf.cli)}</select><button type="button" class="sm" data-a="pfNovoCli" style="flex:none">Novo</button></div></label>
<div class="seg" role="group" aria-label="Tipo"><button type="button" data-pft="venda" aria-pressed="${pf.tipo==='venda'}">Venda</button><button type="button" data-pft="consig" aria-pressed="${pf.tipo==='consig'}">Consignado</button></div>
<p class="hint" style="margin:0" id="pfTipoHint"></p>
<div class="row" style="margin:0"><label>Data do pedido<input type="date" data-pf="data" value="${esc(pf.data)}"></label>
<label>Situação<select data-pf="status"><option value="orcamento" ${pf.status==='orcamento'?'selected':''}>Orçamento (não reserva estoque)</option><option value="confirmado" ${pf.status==='confirmado'?'selected':''}>Confirmado, a entregar</option><option value="entregue" ${pf.status==='entregue'?'selected':''}>Já entregue</option>${pf.id?`<option value="cancelado" ${pf.status==='cancelado'?'selected':''}>Cancelado</option>`:''}</select></label></div>
<h3 style="margin:6px 0 0">Produtos</h3>
${P.length?'':'<p class="msg warn" style="margin:0">Nenhum produto cadastrado. Vá em Produtos e toque em Trazer catálogo 2026.</p>'}
<div class="items" id="pfItems"></div>
<div class="seg"><button type="button" data-a="pfAdd">+ Produto</button></div>
<div class="row ${pf.tipo==='consig'?'hide':''}" id="pfVendaX" style="margin:0"><label>Desconto (R$)<input inputmode="decimal" data-pf="desc" value="${esc(pf.desc)}" placeholder="0,00"></label><label>Frete (R$)<input inputmode="decimal" data-pf="frete" value="${esc(pf.frete)}" placeholder="0,00"></label></div>
<div class="tot"><span id="pfTotL">Total</span><span id="pfTot"></span></div>
<h3 style="margin:6px 0 0">Pagamento</h3>
<div class="row" style="margin:0"><label>Forma<select data-pf="forma">${FORMAS.map(f=>`<option ${f===pf.forma?'selected':''}>${f}</option>`).join('')}</select></label>
<label id="pfCondL" class="${pf.tipo==='consig'?'hide':''}">Prazo<select data-pf="cond">${CONDS.map(([v,t])=>`<option value="${v}" ${v===pf.cond?'selected':''}>${t}</option>`).join('')}</select></label>
<label id="pfVencL" class="${pf.tipo==='venda'&&pf.cond==='data'?'':'hide'}">Vencimento<input type="date" data-pf="venc" value="${esc(pf.venc)}"></label>
<label id="pfPrazoL" class="${pf.tipo==='consig'?'':'hide'}">Dias para pagar depois do acerto<input inputmode="numeric" data-pf="prazo" value="${esc(pf.prazo)}"></label></div>
<h3 style="margin:6px 0 0">Entrega</h3>
<div class="row" style="margin:0"><label>Como<select data-pf="entTipo"><option value="entregar" ${pf.entTipo==='entregar'?'selected':''}>Eu entrego</option><option value="retirar" ${pf.entTipo==='retirar'?'selected':''}>Cliente retira</option></select></label>
<label>Data prevista<input type="date" data-pf="entPrev" value="${esc(pf.entPrev||'')}"></label></div>
<label>Observação<textarea data-pf="obs" placeholder="Condições combinadas, quem recebe">${esc(pf.obs)}</textarea></label>
<p id="pfMsg" class="hint" role="alert"></p>
<div class="seg"><button type="submit" class="red" id="pfSave">Salvar pedido</button><button type="button" data-a="closeM">Cancelar</button></div>
</form>`;
  openM(html,{kind:'pform',noFocus:true});
  if(!pf.itens.length&&P.length)pf.itens.push({prod:'',q:12,p:''});
  renderPfItems();pfTipoHint();
}
function pfTipoHint(){$('pfTipoHint').textContent=pf.tipo==='consig'?'Consignado: os produtos ficam com o cliente. No acerto, o que ele vendeu vira valor a receber e o que sobrou volta ou continua lá.':'Venda: o cliente compra e paga o total.'}
function renderPfItems(){
  const S=stock();
  $('pfItems').innerHTML=pf.itens.map((it,i)=>{const x=prod(it.prod);const st=x?S[x.id]:null;const sub=(+it.q||0)*num(it.p);
    const cx=x&&+x.cx>1&&+it.q?` · ${+it.q%x.cx===0?(+it.q/x.cx)+' cx':(Math.floor(+it.q/x.cx)?Math.floor(+it.q/x.cx)+' cx + ':'')+(+it.q%x.cx)+' un'}`:'';
    return `<div class="it"><label>Produto<select data-it="${i}" data-k="prod">${prodOptions(it.prod)}</select></label>
<label>Qtd (un)<input type="number" min="0" step="1" inputmode="numeric" data-it="${i}" data-k="q" value="${esc(it.q)}"></label>
<label>Preço un.<input inputmode="decimal" data-it="${i}" data-k="p" value="${esc(it.p)}"></label>
<button type="button" class="x" data-a="pfRm" data-i="${i}" aria-label="Tirar produto">✕</button>
<div class="sub"><span>${st?`Disponível: ${st.disp}${cx}`:''}</span><span data-sub="${i}">${brl(sub)}</span>${x&&+x.cx>1?`<button type="button" class="sm" data-a="pfCx" data-i="${i}">+1 caixa (${x.cx})</button>`:''}</div></div>`}).join('');
  pfTotal();
}
function pfTotal(){
  const t=pf.itens.reduce((s,i)=>s+(+i.q||0)*num(i.p),0);
  pf.itens.forEach((i,k)=>{const e=document.querySelector(`[data-sub="${k}"]`);if(e)e.textContent=brl((+i.q||0)*num(i.p))});
  if(pf.tipo==='consig'){$('pfTotL').textContent='Valor deixado em consignação';$('pfTot').textContent=brl(t)}
  else{$('pfTotL').textContent='Total';$('pfTot').textContent=brl(Math.max(0,t-num(pf.desc)+num(pf.frete)))}
}
function savePedido(){
  const msg=$('pfMsg');
  if(!pf.cli||!cliOf(pf.cli)){msg.textContent='Escolha o cliente. Se ele ainda não está cadastrado, toque em Novo.';return}
  const itens=[];
  for(const it of pf.itens){if(!it.prod||!(+it.q>0))continue;const ex=itens.find(x=>x.prod===it.prod);if(ex){ex.q+=+it.q}else itens.push({prod:it.prod,q:Math.round(+it.q),p:r2(num(it.p))})}
  if(!itens.length){msg.textContent='Coloque pelo menos um produto com quantidade.';return}
  if(itens.some(i=>!(i.p>0))&&!pf.warnPrice){pf.warnPrice=true;msg.textContent='Tem produto sem preço. Toque em Salvar de novo para salvar assim mesmo.';return}
  if(pf.status==='confirmado'||pf.status==='entregue'){
    const S=stock(),old=pf.id?db.pedidos[pf.id]:null;const short=[];
    for(const i of itens){const st=S[i.prod];let disp=st?st.disp:0;if(old&&(old.status==='confirmado'||old.status==='entregue')){const o=(old.itens||[]).find(x=>x.prod===i.prod);if(o)disp+=o.q}if(i.q>disp)short.push(`${prodName(i.prod)} (pedido ${i.q}, disponível ${disp})`)}
    if(short.length&&!pf.warn){pf.warn=true;msg.innerHTML='<b>Estoque não cobre:</b> '+esc(short.join('; '))+'. Toque em Salvar de novo para salvar assim mesmo, ou ajuste as quantidades.';return}
  }
  const c=cliOf(pf.cli);
  const venc=pf.tipo==='venda'?(pf.cond==='data'?(pf.venc||pf.data):addDays(pf.data,+pf.cond||0)):'';
  const old=pf.id?db.pedidos[pf.id]:null;
  const doc={...(old||{}),id:pf.id||uid('p'),num:pf.num,cli:pf.cli,cliNome:c.emp,tipo:pf.tipo,data:pf.data||today(),itens,desc:pf.tipo==='venda'?r2(num(pf.desc)):0,frete:pf.tipo==='venda'?r2(num(pf.frete)):0,
    forma:pf.forma,cond:pf.cond,venc,prazo:Math.max(0,parseInt(pf.prazo)||0),entTipo:pf.entTipo,entPrev:pf.entPrev||'',status:pf.status,obs:pf.obs.trim(),
    pags:old?old.pags||[]:[],acertos:old?old.acertos||[]:[],nfs:old?old.nfs||[]:[],ax:old?old.ax||null:null,criado:old?old.criado:Date.now()};
  if(pf.status==='entregue'&&!doc.entData)doc.entData=today();
  if(pf.status!=='entregue'){delete doc.entData}
  put('pedidos',doc);closeM();verPedido(doc.id);
}

/* =================================================================
   PEDIDO — ver e agir
   ================================================================= */
function verPedido(id,panel){
  const p=db.pedidos[id];if(!p)return;
  const c=cliOf(p.cli)||{};const f=fat(p),s=saldo(p),ps=payState(p);
  const steps=['orcamento','confirmado','entregue'].map(k=>`<span class="${p.status===k?'on':''}">${STATUS[k]}</span>`).join('')+(p.status==='cancelado'?'<span class="on">Cancelado</span>':'');
  const rows=(p.itens||[]).map(i=>{const a=acertado(p,i.prod);return `<tr><td>${esc(prodName(i.prod))}</td><td class="n">${i.q}</td><td class="n">${dec(i.p)}</td><td class="n">${dec(i.q*i.p)}</td>${p.tipo==='consig'?`<td class="n">${a.v}</td><td class="n">${a.d}</td><td class="n"><b>${p.status==='entregue'?i.q-a.v-a.d:'–'}</b></td>`:''}</tr>`}).join('');
  const nfp=nfPend(p);
  const wa=c.wa?waUrl(c.wa,resumoCliente(p)):'';
  let act='';
  if(p.status==='orcamento')act+=`<button class="red" data-a="pConf" data-id="${p.id}">Confirmar pedido</button>`;
  if(p.status==='confirmado')act+=`<button class="red" data-a="pPanel" data-p="entrega" data-id="${p.id}">Marcar entregue</button>`;
  if(emMaos(p).length)act+=`<button class="red" data-a="pPanel" data-p="acerto" data-id="${p.id}">Fazer acerto</button>`;
  if(s>0)act+=`<button data-a="pPanel" data-p="receber" data-id="${p.id}" class="${act?'':'red'}">Registrar pagamento</button>`;
  if(p.status!=='orcamento'&&p.status!=='cancelado')act+=`<button data-a="pPanel" data-p="nf" data-id="${p.id}">Nota fiscal</button><button data-a="pPanel" data-p="ax" data-id="${p.id}">Automax</button>`;
  if(wa)act+=`<a class="btn" href="${esc(wa)}" target="_blank" rel="noopener">Mandar resumo no WhatsApp</a>`;
  act+=`<button data-a="editPed" data-id="${p.id}">Editar</button>`;
  if(p.status!=='cancelado')act+=`<button class="danger" data-a="pCancel" data-id="${p.id}">Cancelar pedido</button>`;
  if(p.status==='orcamento'||p.status==='cancelado')act+=`<button class="danger" data-a="pDel" data-id="${p.id}">Apagar</button>`;
  const hist=[];
  for(const x of p.pags||[])hist.push([x.data,`Pagamento de ${brl(x.valor)}${x.forma?' ('+esc(x.forma)+')':''}`,`<button class="sm danger" data-a="pagRm" data-id="${p.id}" data-x="${x.id}">Apagar</button>`]);
  for(const a of p.acertos||[]){const it=Object.entries(a.itens||{}).map(([k,x])=>`${esc(prodName(k))}: ${x.v||0} vendidos, ${x.d||0} devolvidos`).join('; ');hist.push([a.data,`Acerto: ${it}. Valor ${brl(acertoVal(p,a))}${a.venc?', vence '+dmy(a.venc):''}`,`<button class="sm danger" data-a="acRm" data-id="${p.id}" data-x="${a.id}">Apagar</button>`])}
  for(const n of p.nfs||[])hist.push([n.data,`${n.tipo==='venda'?'NF de venda':n.tipo==='remessa'?'NF de remessa':'NF'} nº ${esc(n.num)}${n.ref?' (acerto)':''}`,`<button class="sm danger" data-a="nfRm" data-id="${p.id}" data-x="${n.id}">Apagar</button>`]);
  if(p.entData)hist.push([p.entData,`Entregue${p.entObs?': '+esc(p.entObs):''}`,'']);
  if(p.ax&&p.ax.lanc)hist.push([p.ax.data,`Lançado no Automax (${brl(p.ax.lanc)})`,'']);
  hist.sort((a,b)=>(a[0]||'').localeCompare(b[0]||''));
  const html=`<div>${mHead(`Pedido #${p.num}`)}
<div class="nm">${esc(cliName(p))}</div>
<div class="meta">${TIPO[p.tipo]} · ${dmy(p.data)}${c.wa?' · +'+esc(c.wa):''}</div>
<div class="steps" style="margin-top:8px">${steps}</div>
<div class="tw"><table class="t"><thead><tr><th>Produto</th><th class="n">Qtd</th><th class="n">Preço</th><th class="n">Total</th>${p.tipo==='consig'?'<th class="n">Vend.</th><th class="n">Dev.</th><th class="n">Com cliente</th>':''}</tr></thead><tbody>${rows}</tbody></table></div>
${p.tipo==='venda'?`<div class="meta">${p.desc?'Desconto '+brl(p.desc)+' · ':''}${p.frete?'Frete '+brl(p.frete)+' · ':''}</div>`:''}
<div class="tot"><span>${p.tipo==='consig'?'Vendido nos acertos':'Total'}</span><span>${brl(p.tipo==='consig'&&!f?0:f)}</span></div>
<div class="meta"><span class="pill p-${ps.k}">${ps.t}</span>${f>0?`Pago ${brl(pago(p))} · falta ${brl(Math.max(0,s))}`:''}${vencOf(p)&&s>0?` · vence ${dmy(vencOf(p))}`:''} · ${esc(p.forma||'')}</div>
<div class="meta">${p.entTipo==='retirar'?'Cliente retira':'Entrega'}${p.entPrev&&p.status==='confirmado'?' prevista para '+dmy(p.entPrev):''}${p.entData?' · entregue em '+dmy(p.entData):''}</div>
${nfp.length?`<div class="meta late">Falta: ${nfp.map(x=>x.t).join(', ')}</div>`:''}
${p.obs?`<div class="msg">${esc(p.obs)}</div>`:''}
<div id="pPanel"></div>
<div class="acts">${act}</div>
<p id="pvMsg" class="hint"></p>
${hist.length?`<h3>Histórico</h3><ul class="list">${hist.map(h=>`<li><div class="lh"><span><b>${dmy(h[0])}</b> · ${h[1]}</span>${h[2]}</div></li>`).join('')}</ul>`:''}
</div>`;
  openM(html,{kind:'ped',id,panel,noFocus:true,refresh:()=>{if(db.pedidos[id]&&!db.pedidos[id].del&&!(mState&&mState.panel))verPedido(id)}});
  if(panel)renderPanel(p,panel);
}
function renderPanel(p,k){
  const el=$('pPanel');mState.panel=k;if(!el)return;
  if(k==='entrega')el.innerHTML=`<form class="panel" data-form="entrega"><b>Marcar entregue</b><label>Data da entrega<input type="date" name="data" value="${today()}"></label><label>Quem recebeu ou observação<input name="obs"></label>
${p.tipo==='venda'&&saldo(p)>0?`<label class="ck"><input type="checkbox" name="pagou">Recebi o pagamento na entrega (${brl(saldo(p))})</label>`:''}
<p class="hint" style="margin:0">Os produtos saem do estoque${p.tipo==='consig'?' e passam a contar como consignação com o cliente':''}.</p><div class="seg"><button class="red">Confirmar entrega</button><button type="button" data-a="pPanelX">Voltar</button></div></form>`;
  if(k==='receber')el.innerHTML=`<form class="panel" data-form="receber"><b>Registrar pagamento</b><div class="row" style="margin:0"><label>Valor<input name="valor" inputmode="decimal" value="${dec(saldo(p))}"></label><label>Data<input type="date" name="data" value="${today()}"></label>
<label>Forma<select name="forma">${FORMAS.map(f=>`<option ${f===p.forma?'selected':''}>${f}</option>`).join('')}</select></label></div><div class="seg"><button class="red">Salvar pagamento</button><button type="button" data-a="pPanelX">Voltar</button></div></form>`;
  if(k==='acerto'){const em=emMaos(p);el.innerHTML=`<form class="panel" data-form="acerto"><b>Acerto do consignado</b><p class="hint" style="margin:0">Para cada produto, informe quanto o cliente vendeu e quanto devolveu agora. O que não entrar em nenhum dos dois continua com ele.</p>
<div class="tw"><table class="t"><thead><tr><th>Produto</th><th class="n">Com ele</th><th>Vendidos</th><th>Devolvidos</th></tr></thead><tbody>${em.map(x=>`<tr><td>${esc(prodName(x.prod))}<div class="meta">${dec(x.p)} un.</div></td><td class="n">${x.q}</td><td><input type="number" min="0" max="${x.q}" step="1" inputmode="numeric" name="v_${esc(x.prod)}" value="0" style="width:84px"></td><td><input type="number" min="0" max="${x.q}" step="1" inputmode="numeric" name="d_${esc(x.prod)}" value="0" style="width:84px"></td></tr>`).join('')}</tbody></table></div>
<div class="seg"><button type="button" class="sm" data-a="acTudoV">Vendeu tudo</button><button type="button" class="sm" data-a="acTudoD">Devolveu tudo</button></div>
<div class="row" style="margin:0"><label>Data do acerto<input type="date" name="data" value="${today()}"></label><label>Vencimento do valor vendido<input type="date" name="venc" value="${addDays(today(),p.prazo||0)}"></label></div>
<label class="ck"><input type="checkbox" name="pagou">Recebi o valor vendido agora</label>
<p class="hint" style="margin:0" id="acTot"></p><div class="seg"><button class="red">Salvar acerto</button><button type="button" data-a="pPanelX">Voltar</button></div></form>`;acTot()}
  if(k==='nf'){const pend=nfPend(p);el.innerHTML=`<form class="panel" data-form="nf"><b>Nota fiscal</b><p class="hint" style="margin:0">A nota é emitida no Automax. Depois de emitir, anote aqui o número.${p.tipo==='consig'?' No consignado, a regra usual é nota de remessa na entrega e nota de venda do que foi vendido em cada acerto; confirme com seu contador.':''}</p>
<label>Qual nota<select name="which">${pend.map((x,i)=>`<option value="${i}">${esc(x.t)}</option>`).join('')}<option value="outra">Outra nota</option></select></label>
<div class="row" style="margin:0"><label>Número da nota<input name="num" inputmode="numeric" required></label><label>Data de emissão<input type="date" name="data" value="${today()}"></label></div>
<div class="seg"><button class="red">Salvar nota</button><button type="button" data-a="axCopy" data-id="${p.id}">Copiar dados para o Automax</button><button type="button" data-a="pPanelX">Voltar</button></div></form>`}
  if(k==='ax'){const f=fat(p),l=(p.ax&&p.ax.lanc)||0;el.innerHTML=`<form class="panel" data-form="ax"><b>Lançar no Automax</b><p class="hint" style="margin:0">Copie os dados, lance a nota e a conta a receber no Automax e marque aqui. ${l?`Já lançado: ${brl(l)}.`:''}</p>
<textarea readonly id="axText" style="min-height:160px">${esc(axText(p))}</textarea>
<div class="seg"><button type="button" class="red" data-a="axCopy" data-id="${p.id}">Copiar dados</button>${f>0&&l<f-0.004?`<button type="button" data-a="axMark" data-id="${p.id}">Marcar ${brl(f)} como lançado</button>`:''}${l?`<button type="button" class="danger" data-a="axUnmark" data-id="${p.id}">Desmarcar</button>`:''}<button type="button" data-a="pPanelX">Voltar</button></div></form>`}
  const ff=el.querySelector('input:not([type=checkbox]),select');if(ff)ff.focus();
  el.scrollIntoView({block:'nearest'});
}
function acTot(){const fm=document.querySelector('[data-form=acerto]');if(!fm||!mState)return;const p=db.pedidos[mState.id];let v=0;for(const x of emMaos(p))v+=(+fm.elements['v_'+x.prod].value||0)*x.p;$('acTot').textContent='Valor vendido neste acerto: '+brl(v)}
function submitPanel(fm){
  const p={...db.pedidos[mState.id]};const E=n=>fm.elements[n];
  const k=fm.dataset.form;
  if(k==='entrega'){p.status='entregue';p.entData=E('data').value||today();p.entObs=E('obs').value.trim();
    if(E('pagou')&&E('pagou').checked)p.pags=[...(p.pags||[]),{id:uid('g'),data:p.entData,valor:saldo(p),forma:p.forma}]}
  if(k==='receber'){const v=r2(num(E('valor').value));if(!(v>0)){$('pvMsg').textContent='Informe o valor recebido.';return}
    p.pags=[...(p.pags||[]),{id:uid('g'),data:E('data').value||today(),valor:v,forma:E('forma').value}]}
  if(k==='acerto'){const it={};let any=false,bad='';
    for(const x of emMaos(p)){const v=Math.max(0,parseInt(E('v_'+x.prod).value)||0),d=Math.max(0,parseInt(E('d_'+x.prod).value)||0);if(v+d>x.q)bad=prodName(x.prod);if(v||d){it[x.prod]={v,d};any=true}}
    if(bad){$('pvMsg').textContent=`${bad}: vendidos mais devolvidos passam do que está com o cliente.`;return}
    if(!any){$('pvMsg').textContent='Informe pelo menos um vendido ou devolvido.';return}
    const a={id:uid('a'),data:E('data').value||today(),venc:E('venc').value||'',itens:it};p.acertos=[...(p.acertos||[]),a];
    if(E('pagou').checked){const v=r2(acertoVal(p,a));if(v>0)p.pags=[...(p.pags||[]),{id:uid('g'),data:a.data,valor:v,forma:p.forma}]}}
  if(k==='nf'){const n=E('num').value.trim();if(!n){$('pvMsg').textContent='Informe o número da nota.';return}
    const w=E('which').value,pend=nfPend(p),x=w==='outra'?{tipo:'outra',ref:''}:pend[+w];
    p.nfs=[...(p.nfs||[]),{id:uid('n'),tipo:x.tipo,ref:x.ref||'',num:n,data:E('data').value||today()}]}
  mState.panel=null;put('pedidos',p);if(!mState||mState.id!==p.id)verPedido(p.id);if($('pvMsg'))$('pvMsg').textContent='Salvo.';
}
function resumoCliente(p){
  const c=cliOf(p.cli)||{};
  const L=[`Olá${c.nome?', '+first(c.nome):''}! Segue o ${p.tipo==='consig'?'resumo dos produtos em consignação':'resumo do seu pedido'} na Your Body (#${p.num}, ${dmy(p.data)}):`];
  for(const i of p.itens||[])L.push(`• ${i.q} un ${prodName(i.prod)} x ${brl(i.p)} = ${brl(i.q*i.p)}`);
  if(p.tipo==='venda'){if(p.desc)L.push(`Desconto: ${brl(p.desc)}`);if(p.frete)L.push(`Frete: ${brl(p.frete)}`);L.push(`Total: ${brl(fat(p)||itensTotal(p))}`);L.push(`Pagamento: ${p.forma}${p.venc&&p.venc!==p.data?', vencimento '+dmy(p.venc):''}`)}
  else L.push(`Valor em consignação: ${brl(itensTotal(p))}. No acerto, você paga só o que vendeu.`);
  if(p.status==='confirmado'&&p.entPrev)L.push(`${p.entTipo==='retirar'?'Retirada':'Entrega'} prevista: ${dmy(p.entPrev)}`);
  L.push('Obrigado!');return L.join('\n');
}
function axText(p,acId){
  const c=cliOf(p.cli)||{};const L=[];
  L.push(`CLIENTE: ${c.razao||c.emp||p.cliNome}${c.razao&&c.emp&&c.razao!==c.emp?' ('+c.emp+')':''}`);
  if(c.doc)L.push(`CNPJ/CPF: ${c.doc}`);if(c.end)L.push(`Endereço: ${c.end}`);if(c.email)L.push(`E-mail: ${c.email}`);if(c.wa)L.push(`WhatsApp: +${c.wa}`);
  L.push(`PEDIDO #${p.num} · ${TIPO[p.tipo]} · ${dmy(p.data)}`);
  const item=(id,q,pr)=>{const x=prod(id)||{};return `- ${x.nome||'Produto'}${x.peso?' '+x.peso:''}${x.ean?' · EAN '+x.ean:''}${x.sku?' · cód. '+x.sku:''}: ${q} un x ${dec(pr)} = ${dec(q*pr)}`};
  if(p.tipo==='venda'){L.push('ITENS:');for(const i of p.itens)L.push(item(i.prod,i.q,i.p));if(p.desc)L.push(`Desconto: ${dec(p.desc)}`);if(p.frete)L.push(`Frete: ${dec(p.frete)}`);L.push(`TOTAL: ${dec(fat(p)||itensTotal(p))}`);L.push(`Pagamento: ${p.forma}, vencimento ${dmy(p.venc||p.data)}`)}
  else{L.push('REMESSA EM CONSIGNAÇÃO:');for(const i of p.itens)L.push(item(i.prod,i.q,i.p));L.push(`Valor da remessa: ${dec(itensTotal(p))}`);
    for(const a of p.acertos||[]){if(acId&&a.id!==acId)continue;const v=Object.entries(a.itens).filter(([,x])=>x.v>0);if(!v.length)continue;L.push(`VENDIDO NO ACERTO DE ${dmy(a.data)}:`);for(const [k,x] of v)L.push(item(k,x.v,priceIn(p,k)));L.push(`Total vendido: ${dec(acertoVal(p,a))} · vencimento ${dmy(a.venc||a.data)}`)}}
  const pg=pago(p);if(pg)L.push(`Já recebido: ${dec(pg)}`);
  return L.join('\n');
}

/* =================================================================
   ENTREGAS
   ================================================================= */
let entRoute=null;
function renderEntregas(){
  if(view!=='entregas')return;
  const P=live('pedidos');
  const pend=P.filter(p=>p.status==='confirmado').sort((a,b)=>(a.entPrev||'9').localeCompare(b.entPrev||'9'));
  $('entlist').innerHTML=pend.length?pend.map(p=>{const c=cliOf(p.cli)||{};const li=pedLine(p);
    const ex=`${c.end?`<div class="meta">${esc(c.end)}</div>`:''}<div class="acts"><button class="red sm" data-a="verPed" data-p="entrega" data-id="${p.id}">Marcar entregue</button>${c.la!=null?`<a class="btn sm" href="https://www.google.com/maps/dir/?api=1&destination=${c.la},${c.lo}" target="_blank" rel="noopener">Maps</a><a class="btn sm" href="https://waze.com/ul?ll=${c.la},${c.lo}&navigate=yes" target="_blank" rel="noopener">Waze</a>`:c.end?`<a class="btn sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.end)}" target="_blank" rel="noopener">Maps</a>`:''}${c.wa?`<a class="btn sm" href="${esc(waUrl(c.wa))}" target="_blank" rel="noopener">WhatsApp</a>`:''}</div>`;
    return li.replace(/<div class="acts">[\s\S]*?<\/div><\/li>$/,ex+'</li>')}).join(''):'<li class="empty">Nenhuma entrega pendente.</li>';
  const done=P.filter(p=>p.status==='entregue'&&p.entData&&daysTo(p.entData)>=-15).sort((a,b)=>b.entData.localeCompare(a.entData));
  $('entdone').innerHTML=done.length?done.map(pedLine).join(''):'<li class="empty">Nada entregue nos últimos 15 dias.</li>';
  renderEntRoute();
}
function rotaEnt(){
  const pend=live('pedidos').filter(p=>p.status==='confirmado'&&p.entTipo!=='retirar'&&(!p.entPrev||daysTo(p.entPrev)<=0));
  const all=pend.length?pend:live('pedidos').filter(p=>p.status==='confirmado'&&p.entTipo!=='retirar');
  const seen=new Set(),pts=[],sem=[];
  for(const p of all){const c=cliOf(p.cli);if(!c||seen.has(p.cli))continue;seen.add(p.cli);if(c.la!=null)pts.push({la:c.la,lo:c.lo,p:c.pid||'',n:c.emp,cli:c.id});else sem.push(c.emp)}
  if(!pts.length){entRoute={stops:[],sem,km:0,todas:!pend.length};renderEntRoute();return}
  const {order,km}=optimise(pts,null);entRoute={stops:order,sem,km,todas:!pend.length};renderEntRoute();
}
function renderEntRoute(){
  const el=$('entroute');if(!entRoute){el.innerHTML='';return}
  const s=entRoute.stops;
  if(!s.length){el.innerHTML=`<p class="msg">Nenhum cliente com localização nas entregas pendentes.${entRoute.sem.length?' Sem localização: '+esc(entRoute.sem.join(', '))+'. Cadastre o cliente pela busca do mapeamento para ele ganhar localização.':''}</p>`;return}
  el.innerHTML=`<div class="msg"><b>${s.length} ${s.length===1?'parada':'paradas'}, cerca de ${Math.round(entRoute.km)} km</b>${entRoute.todas?' (não há entregas para hoje; usei todas as pendentes)':' (entregas de hoje e atrasadas)'}
<ol>${s.map(x=>`<li>${esc(x.n)}</li>`).join('')}</ol><div class="legs">${legs(s)}</div>${entRoute.sem.length?`<p class="hint">Sem localização, fora da rota: ${esc(entRoute.sem.join(', '))}.</p>`:''}</div>`;
}

/* =================================================================
   ESTOQUE
   ================================================================= */
function renderEstoque(){
  if(view!=='estoque')return;
  const S=stock(),P=live('produtos').sort((a,b)=>a.nome.localeCompare(b.nome,'pt'));
  $('stlist').innerHTML=P.length?P.map(x=>{const s=S[x.id],low=(+x.min||0)>0&&s.disp<+x.min;
    return `<li><div class="lh"><div><div class="nm">${esc(x.nome)}${x.peso?` <span class="meta">${esc(x.peso)}</span>`:''}</div>${x.ativo===false?'<div class="meta">Inativo</div>':''}${low?`<div class="late">Abaixo do mínimo (${x.min})</div>`:''}</div><button class="sm" data-a="movsProd" data-id="${x.id}">Histórico</button></div>
<div class="grid3"><div>Em estoque<b>${s.fis}</b></div><div>Reservado<b>${s.res}</b></div><div class="${low?'low':''}">Disponível<b>${s.disp}</b></div><div>Consignado<b>${s.cons}</b></div></div></li>`}).join(''):'<li class="empty">Nenhum produto. Vá em Produtos e toque em Trazer catálogo 2026.</li>';
  const byC={};for(const p of live('pedidos'))for(const x of emMaos(p)){(byC[p.cli]=byC[p.cli]||{n:cliName(p),it:{},v:0,ped:[]});byC[p.cli].it[x.prod]=(byC[p.cli].it[x.prod]||0)+x.q;byC[p.cli].v+=x.q*x.p;if(!byC[p.cli].ped.includes(p.id))byC[p.cli].ped.push(p.id)}
  const C=Object.values(byC).sort((a,b)=>b.v-a.v);
  $('conslist').innerHTML=C.length?C.map(c=>`<li><div class="lh"><div class="nm">${esc(c.n)}</div><div class="v">${brl(c.v)}</div></div><div class="meta">${Object.entries(c.it).map(([k,q])=>`${q} ${esc(prodName(k))}`).join(', ')}</div><div class="acts">${c.ped.map(id=>`<button class="sm" data-a="verPed" data-p="acerto" data-id="${id}">Acerto do #${db.pedidos[id].num}</button>`).join('')}</div></li>`).join(''):'<li class="empty">Nenhum produto em consignação.</li>';
  $('movtab').innerHTML=movRows(live('movs').sort((a,b)=>(b.data||'').localeCompare(a.data||'')||b.upd-a.upd).slice(0,30));
}
const MOVT={entrada:'Entrada',ajuste:'Contagem',perda:'Perda'};
function movRows(M){return M.length?`<thead><tr><th>Data</th><th>Produto</th><th>Tipo</th><th class="n">Qtd</th><th>Ref.</th><th></th></tr></thead><tbody>${M.map(m=>`<tr><td>${dm(m.data)}</td><td>${esc(prodName(m.prod))}</td><td>${MOVT[m.tipo]||m.tipo}</td><td class="n">${m.q>0?'+':''}${m.q}</td><td>${esc(m.ref||'')}</td><td><button class="sm danger" data-a="movRm" data-id="${m.id}">Apagar</button></td></tr>`).join('')}</tbody>`:'<tbody><tr><td class="empty">Nenhuma movimentação ainda. Pedidos entregues e acertos também mexem no estoque.</td></tr></tbody>'}
function entradaForm(){
  const P=live('produtos');if(!P.length){location.hash="#produtos";return}
  openM(`<form data-form="entradaM">${mHead('Entrada no estoque')}
<label>Tipo<select name="tipo"><option value="entrada">Entrada (compra ou recebimento)</option><option value="perda">Saída por perda, avaria ou brinde</option></select></label>
<label>Produto<select name="prod" required>${prodOptions('')}</select></label>
<div class="row" style="margin:0"><label>Quantidade (un)<input name="q" type="number" min="1" step="1" inputmode="numeric" required></label><label>Custo unitário (opcional)<input name="custo" inputmode="decimal"></label></div>
<div class="row" style="margin:0"><label>Data<input type="date" name="data" value="${today()}"></label><label>Nota ou fornecedor<input name="ref"></label></div>
<p class="hint" id="mMsg"></p><div class="seg"><button class="red">Salvar</button><button type="button" data-a="closeM">Cancelar</button></div></form>`,{kind:'entrada'});
}
function contagemForm(){
  const S=stock(),P=live('produtos').filter(x=>x.ativo!==false).sort((a,b)=>a.nome.localeCompare(b.nome,'pt'));if(!P.length){location.hash="#produtos";return}
  openM(`<form data-form="contagem">${mHead('Contagem de estoque')}
<p class="hint" style="margin:0">Conte o que está com você (sem contar o que está nos clientes) e escreva a quantidade. Deixe em branco o que não contou. A diferença vira um ajuste.</p>
<div class="tw"><table class="t"><thead><tr><th>Produto</th><th class="n">No sistema</th><th>Contado</th></tr></thead><tbody>${P.map(x=>`<tr><td>${esc(x.nome)}</td><td class="n">${S[x.id].fis}</td><td><input name="c_${esc(x.id)}" type="number" min="0" step="1" inputmode="numeric" style="width:96px"></td></tr>`).join('')}</tbody></table></div>
<label>Data<input type="date" name="data" value="${today()}"></label>
<p class="hint" id="mMsg"></p><div class="seg"><button class="red">Salvar contagem</button><button type="button" data-a="closeM">Cancelar</button></div></form>`,{kind:'contagem'});
}
/* ---------- XML da NF-e ---------- */
let xmlData=null;
function xmlForm(){
  xmlData=null;
  openM(`<form data-form="xml">${mHead('Entrada por XML da nota')}
<p class="hint" style="margin:0">Escolha o arquivo XML da nota de compra (o mesmo que chega no e-mail). Eu leio os produtos e mostro antes de salvar.</p>
<input type="file" id="xmlFile" accept=".xml,text/xml,application/xml">
<div id="xmlOut"></div><p class="hint" id="mMsg"></p>
<div class="seg"><button class="red" id="xmlSave" disabled>Dar entrada</button><button type="button" data-a="closeM">Cancelar</button></div></form>`,{kind:'xml'});
}
function parseNFe(text){
  const doc=new DOMParser().parseFromString(text,'application/xml');
  if(doc.getElementsByTagName('parsererror').length)throw new Error('O arquivo não é um XML válido.');
  const T=(el,n)=>{const x=el&&el.getElementsByTagName(n)[0];return x?x.textContent.trim():''};
  const inf=doc.getElementsByTagName('infNFe')[0];if(!inf)throw new Error('Não achei uma NF-e neste arquivo.');
  const emit=inf.getElementsByTagName('emit')[0],ide=inf.getElementsByTagName('ide')[0];
  const itens=[...inf.getElementsByTagName('det')].map(d=>{const p=d.getElementsByTagName('prod')[0];return{cod:T(p,'cProd'),ean:T(p,'cEAN'),nome:T(p,'xProd'),un:T(p,'uCom'),q:+T(p,'qCom')||0,vu:+T(p,'vUnCom')||0}});
  return{chave:(inf.getAttribute('Id')||'').replace(/^NFe/,''),num:T(ide,'nNF'),data:(T(ide,'dhEmi')||T(ide,'dEmi')).slice(0,10),emit:T(emit,'xFant')||T(emit,'xNome'),itens};
}
function matchProd(it){
  const P=live('produtos');
  if(it.ean&&/^\d{8,14}$/.test(it.ean)){const m=P.find(x=>x.ean===it.ean);if(m)return m.id}
  const w=s=>new Set(un(s).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(t=>t.length>2&&!['sem','gluten','para','com','kippys','mistura'].includes(t)));
  const a=w(it.nome);let best=null,bs=0;
  for(const x of P){const b=w(x.nome);let s=0;for(const t of b)if(a.has(t))s++;const sc=s/Math.max(1,b.size);if(sc>bs){bs=sc;best=x.id}}
  return bs>=0.5?best:'';
}
function renderXml(){
  const n=xmlData;const dup=live('movs').some(m=>m.nfKey&&m.nfKey===n.chave);
  $('xmlOut').innerHTML=`<div class="msg"><b>NF ${esc(n.num)}</b> · ${esc(n.emit)} · ${dmy(n.data)}${dup?'<div class="late">Esta nota já deu entrada no estoque antes. Salvar de novo duplica as quantidades.</div>':''}</div>
<div class="tw"><table class="t"><thead><tr><th>Item da nota</th><th class="n">Qtd</th><th class="n">Custo</th><th>Produto no sistema</th></tr></thead><tbody>${n.itens.map((it,i)=>`<tr><td>${esc(it.nome)}<div class="meta">${esc(it.un)}${it.ean&&it.ean!=='SEM GTIN'?' · EAN '+esc(it.ean):''}</div></td><td class="n">${it.q}</td><td class="n">${dec(it.vu)}</td><td><select data-xi="${i}"><option value="">Não dar entrada</option><option value="__novo" ${it.match==='__novo'?'selected':''}>Criar produto novo</option>${live('produtos').sort((a,b)=>a.nome.localeCompare(b.nome,'pt')).map(x=>`<option value="${esc(x.id)}" ${x.id===it.match?'selected':''}>${esc(x.nome)}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>
<p class="hint">Se a nota vem em caixas e o sistema conta em unidades, confira a quantidade antes de salvar.</p>`;
  $('xmlSave').disabled=false;
}
function saveXml(){
  const n=xmlData;if(!n)return;const dup=live('movs').some(m=>m.nfKey&&m.nfKey===n.chave);
  if(dup&&!xmlData.ok){xmlData.ok=true;$('mMsg').textContent='Esta nota já entrou. Toque em Dar entrada de novo para lançar mesmo assim.';return}
  let k=0;
  for(const it of n.itens){let pid=it.match;if(!pid)continue;
    if(pid==='__novo'){pid=uid('x');put('produtos',{id:pid,nome:it.nome,marca:n.emit,peso:'',sku:it.cod,ean:/^\d{8,14}$/.test(it.ean)?it.ean:'',preco:0,custo:r2(it.vu),cx:12,min:0,ativo:true})}
    else{const x=prod(pid);if(x&&it.vu)put('produtos',{...x,custo:r2(it.vu),ean:x.ean||(/^\d{8,14}$/.test(it.ean)?it.ean:'')})}
    put('movs',{id:uid('m'),tipo:'entrada',prod:pid,q:Math.round(it.q),custo:r2(it.vu),data:n.data||today(),ref:`NF ${n.num} ${n.emit}`.trim(),nfKey:n.chave});k++}
  closeM();toast(`${k} ${k===1?'produto entrou':'produtos entraram'} no estoque pela NF ${n.num}.`);
}
function toast(t){const e=document.createElement('div');e.className='msg';e.setAttribute('role','status');e.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--nav) + 16px);z-index:70;box-shadow:0 4px 20px rgba(0,0,0,.25);max-width:90vw';e.textContent=t;document.body.appendChild(e);setTimeout(()=>e.remove(),4500)}

/* =================================================================
   A RECEBER
   ================================================================= */
let recF='abertos';
function renderReceber(){
  if(view!=='receber')return;
  const P=live('pedidos'),mon=today().slice(0,7);
  let v=0,av=0,mes=0,nv=0,na=0;
  for(const p of P){const s=saldo(p);if(s>0){if(payState(p).k==='vencido'){v+=s;nv++}else{av+=s;na++}}for(const g of p.pags||[])if((g.data||'').startsWith(mon))mes+=+g.valor||0}
  $('reckpis').innerHTML=`<div class="kpi ${v?'alert':''}"><span>Vencido</span><strong>${brl(v)}</strong><small>${nv} ${nv===1?'pedido':'pedidos'}</small></div><div class="kpi"><span>A vencer</span><strong>${brl(av)}</strong><small>${na} ${na===1?'pedido':'pedidos'}</small></div><div class="kpi"><span>Recebido no mês</span><strong>${brl(mes)}</strong><small>${new Date().toLocaleDateString('pt-BR',{month:'long'})}</small></div>`;
  $('recf').innerHTML=[['abertos','Em aberto'],['vencidos','Vencidos'],['pagos','Recebidos']].map(([k,t])=>`<button class="chip" data-rf="${k}" aria-pressed="${recF===k}">${t}</button>`).join('');
  let L;
  if(recF==='pagos'){const G=[];for(const p of P)for(const g of p.pags||[])G.push({p,g});G.sort((a,b)=>(b.g.data||'').localeCompare(a.g.data||''));
    $('reclist').innerHTML=G.length?G.slice(0,100).map(({p,g})=>`<li><div class="lh"><div><div class="nm">${esc(cliName(p))}</div><div class="meta">${dmy(g.data)} · pedido #${p.num} · ${esc(g.forma||'')}</div></div><div class="v okc">${brl(g.valor)}</div></div><div class="acts"><button class="sm" data-a="verPed" data-id="${p.id}">Abrir pedido</button></div></li>`).join(''):'<li class="empty">Nenhum pagamento registrado ainda.</li>';return}
  L=P.filter(p=>saldo(p)>0&&(recF!=='vencidos'||payState(p).k==='vencido')).sort((a,b)=>(vencOf(a)||'9').localeCompare(vencOf(b)||'9'));
  $('reclist').innerHTML=L.length?L.map(p=>{const c=cliOf(p.cli)||{},s=saldo(p),vv=vencOf(p),late=vv&&daysTo(vv)<0;
    const txt=`Olá${c.nome?', '+first(c.nome):''}! Tudo bem? Passando para lembrar do pedido #${p.num} da Your Body, com ${brl(s)} em aberto${vv?`, vencimento ${dmy(vv)}`:''}. Qualquer dúvida, me chama. Obrigado!`;
    return `<li><div class="lh"><div><div class="nm">${esc(cliName(p))}</div><div class="meta">Pedido #${p.num} · ${TIPO[p.tipo]} · ${esc(p.forma||'')}</div></div><div class="v">${brl(s)}${pago(p)>0?`<div class="meta">de ${brl(fat(p))}</div>`:''}</div></div>
<div class="meta">${vv?(late?`<span class="late">Venceu em ${dmy(vv)} (${-daysTo(vv)} ${-daysTo(vv)===1?'dia':'dias'})</span>`:daysTo(vv)===0?'<b>Vence hoje</b>':`Vence em ${dmy(vv)}`):'Sem vencimento'}</div>
<div class="acts"><button class="red sm" data-a="verPed" data-p="receber" data-id="${p.id}">Registrar pagamento</button>${c.wa?`<a class="btn sm" href="${esc(waUrl(c.wa,txt))}" target="_blank" rel="noopener">Lembrar no WhatsApp</a>`:''}<button class="sm" data-a="verPed" data-id="${p.id}">Abrir pedido</button></div></li>`}).join(''):'<li class="empty">Nada em aberto neste filtro.</li>';
}

/* =================================================================
   PRODUTOS
   ================================================================= */
function renderProdutos(){
  if(view!=='produtos')return;
  const S=stock(),P=live('produtos').sort((a,b)=>(a.ativo===false)-(b.ativo===false)||a.nome.localeCompare(b.nome,'pt'));
  const miss=CATALOGO.filter(c=>!P.some(x=>x.ean===c[4]||un(x.nome)===un(c[0]))).length;
  $('catbtn').classList.toggle('hide',!miss);$('catbtn').textContent=P.length?`Trazer do catálogo 2026 (${miss} ${miss===1?'falta':'faltam'})`:'Trazer catálogo 2026';
  $('prodlist').innerHTML=P.length?P.map(x=>`<li><div class="lh"><div><div class="nm">${esc(x.nome)}${x.peso?` <span class="meta">${esc(x.peso)}</span>`:''}</div>
<div class="meta">${esc(x.marca||'')}${x.ean?' · EAN '+esc(x.ean):''}${x.cx>1?` · caixa com ${x.cx}`:''}${x.ativo===false?' · <b>inativo</b>':''}</div>
<div class="meta">Venda ${brl(x.preco)} un.${x.cx>1?` (${brl(x.preco*x.cx)} a caixa)`:''}${x.custo?` · custo ${brl(x.custo)}`:''}${x.custo&&x.preco?` · margem ${Math.round((1-x.custo/x.preco)*100)}%`:''} · disponível ${S[x.id].disp}${x.min?` · mínimo ${x.min}`:''}</div></div>
<button class="sm" data-a="editProd" data-id="${x.id}">Editar</button></div></li>`).join(''):'<li class="empty">Nenhum produto ainda. Toque em Trazer catálogo 2026 para cadastrar os 7 produtos da tabela de preços.</li>';
}
function trazerCatalogo(){
  const P=live('produtos');let k=0;
  for(const [nome,marca,peso,preco,ean] of CATALOGO){if(P.some(x=>x.ean===ean||un(x.nome)===un(nome)))continue;put('produtos',{id:uid('x'),nome,marca,peso,sku:'',ean,preco,custo:0,cx:12,min:12,ativo:true});k++}
  toast(k?`${k} produtos cadastrados com os preços da tabela 2026. O custo entra quando você der entrada pelo XML da nota.`:'Os produtos do catálogo já estão cadastrados.');
}
function prodForm(id){
  const x=id?prod(id):{nome:'',marca:'',peso:'',sku:'',ean:'',preco:'',custo:'',cx:12,min:0,ativo:true};
  openM(`<form data-form="prod">${mHead(id?'Editar produto':'Novo produto')}<input type="hidden" name="id" value="${esc(id||'')}">
<label>Nome<input name="nome" required value="${esc(x.nome)}"></label>
<div class="row" style="margin:0"><label>Marca<input name="marca" value="${esc(x.marca)}"></label><label>Peso<input name="peso" value="${esc(x.peso)}" placeholder="270 g"></label></div>
<div class="row" style="margin:0"><label>Preço de venda (un.)<input name="preco" inputmode="decimal" value="${x.preco?dec(x.preco):''}"></label><label>Custo (un.)<input name="custo" inputmode="decimal" value="${x.custo?dec(x.custo):''}"></label></div>
<div class="row" style="margin:0"><label>Unidades por caixa<input name="cx" type="number" min="1" step="1" value="${esc(x.cx||1)}"></label><label>Estoque mínimo (un.)<input name="min" type="number" min="0" step="1" value="${esc(x.min||0)}"></label></div>
<div class="row" style="margin:0"><label>Código de barras (EAN)<input name="ean" inputmode="numeric" value="${esc(x.ean)}"></label><label>Código interno<input name="sku" value="${esc(x.sku)}"></label></div>
<label class="ck"><input type="checkbox" name="ativo" ${x.ativo!==false?'checked':''}>Ativo (aparece nos pedidos)</label>
<p class="hint" id="mMsg"></p><div class="seg"><button class="red">Salvar produto</button><button type="button" data-a="closeM">Cancelar</button></div></form>`,{kind:'prod'});
}

/* =================================================================
   AUTOMAX
   ================================================================= */
function renderAutomax(){
  if(view!=='automax')return;
  const P=live('pedidos').sort((a,b)=>(a.data||'').localeCompare(b.data||''));
  const nf=[];for(const p of P)for(const x of nfPend(p))nf.push({p,x});
  $('axnf').innerHTML=nf.length?nf.map(({p,x})=>`<li><div class="lh"><div><div class="nm">${esc(cliName(p))}</div><div class="meta">Pedido #${p.num} · ${esc(x.t)} · ${brl(x.ref?acertoVal(p,(p.acertos||[]).find(a=>a.id===x.ref)):p.tipo==='consig'?itensTotal(p):fat(p))}</div></div></div>
<div class="acts"><button class="sm red" data-a="axCopy" data-id="${p.id}" data-ac="${esc(x.ref)}">Copiar dados</button><button class="sm" data-a="verPed" data-p="nf" data-id="${p.id}">Informar número da nota</button></div></li>`).join(''):'<li class="empty">Nenhuma nota pendente.</li>';
  const fin=P.filter(finPend);
  $('axfin').innerHTML=fin.length?fin.map(p=>`<li><div class="lh"><div><div class="nm">${esc(cliName(p))}</div><div class="meta">Pedido #${p.num} · ${TIPO[p.tipo]} · vence ${dmy(vencOf(p))} · ${esc(p.forma||'')}</div></div><div class="v">${brl(fat(p)-((p.ax&&p.ax.lanc)||0))}</div></div>
<div class="acts"><button class="sm red" data-a="axCopy" data-id="${p.id}">Copiar dados</button><button class="sm" data-a="axMark" data-id="${p.id}">Marcar como lançado</button></div></li>`).join(''):'<li class="empty">Nenhuma conta a receber pendente de lançamento.</li>';
}
function csvDown(name,rows){
  const t='\ufeff'+rows.map(r=>r.map(v=>{v=v==null?'':String(v);return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(';')).join('\r\n');
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv;charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);$('csvmsg').textContent=`Planilha ${name} baixada. Abre no Excel ou no Google Planilhas.`}
  catch(e){copy(t,$('csvmsg'),'Não consegui baixar aqui; a planilha foi copiada. Cole no Google Planilhas.')}
}
function csvPedidos(){
  const R=[['Pedido','Data','Tipo','Situação','Cliente','Razão social','CNPJ/CPF','Produto','EAN','Qtd','Preço un.','Total item','Desconto','Frete','Total do pedido','Forma','Vencimento','Pago','Em aberto','Notas','Lançado no Automax']];
  for(const p of live('pedidos').sort((a,b)=>a.num-b.num)){const c=cliOf(p.cli)||{};
    for(const i of p.itens||[])R.push([p.num,dmy(p.data),TIPO[p.tipo],STATUS[p.status],c.emp||p.cliNome,c.razao||'',c.doc||'',prodName(i.prod),(prod(i.prod)||{}).ean||'',i.q,dec(i.p),dec(i.q*i.p),dec(p.desc),dec(p.frete),dec(p.tipo==='consig'?itensTotal(p):fat(p)),p.forma,dmy(vencOf(p)),dec(pago(p)),dec(Math.max(0,saldo(p))),(p.nfs||[]).map(n=>n.num).join(' '),p.ax&&p.ax.lanc?'sim':'não'])}
  csvDown('pedidos-your-body-'+today()+'.csv',R);
}
function csvClientes(){
  const R=[['Nome','Razão social','CNPJ/CPF','Contato','WhatsApp','E-mail','Endereço','Observações']];
  for(const c of Object.values(clients).sort((a,b)=>a.emp.localeCompare(b.emp,'pt')))R.push([c.emp,c.razao||'',c.doc||'',c.nome||'',c.wa?'+'+c.wa:'',c.email||'',c.end||'',c.obs||'']);
  csvDown('clientes-your-body-'+today()+'.csv',R);
}

/* =================================================================
   CLIENTES (lista, cadastro e mensagem de estoque)
   ================================================================= */
const day0=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const dueAt=c=>day0(c.last)+every*DAY;
const left=c=>Math.round((dueAt(c)-day0(Date.now()))/DAY);
const fmtD=t=>new Date(t).toLocaleDateString('pt-BR');
function msgFor(c){return tpl.replace(/\{nome\}/g,first(c.nome)||c.emp).replace(/\{empresa\}/g,c.emp)}
const waLink=c=>waUrl(c.wa,msgFor(c));
let editing=null,cliReturn=false;
function openForm(id,pid){
  const c=id?clients[id]:null,r=pid?byId[pid]:null;
  editing=c?c.id:(pid||('m'+Date.now()));
  $('dlgt').textContent=c?'Editar cliente':'Cadastrar cliente';
  $('fEmp').value=c?c.emp:(r?r.n:'');$('fNome').value=c?c.nome||'':'';
  $('fWa').value=c?c.wa||'':(r?normW(r.w||r.t):'');$('fEnd').value=c?c.end||'':(r?[r.a,r.b,r.ci].filter(Boolean).join(' · '):'');
  $('fRazao').value=c?c.razao||'':'';$('fDoc').value=c?c.doc||'':'';$('fEmail').value=c?c.email||'':'';
  $('fTipo').value=c&&c.tipo==='consig'?'consig':'venda';$('fPrazo').value=String(c&&c.prazo||0);
  const la0=c?c.la:(r?r.la:null),lo0=c?c.lo:(r?r.lo:null);$('fLoc').value=la0!=null?`${(+la0).toFixed(6)}, ${(+lo0).toFixed(6)}`:'';
  $('fObs').value=c?c.obs||'':'';$('fFirst').value='0';$('fFirstL').classList.toggle('hide',!!c);
  $('fDel').classList.toggle('hide',!c);$('fDel').textContent='Remover cliente';$('fDel').dataset.armed='';$('fMsg').textContent='';
  $('dlg').classList.remove('hide');$('fEmp').focus();
}
function closeForm(){$('dlg').classList.add('hide');editing=null;cliReturn=false}
function submitForm(){
  const wa=normW($('fWa').value);
  if(!$('fEmp').value.trim()){$('fMsg').textContent='Escreva o nome da empresa.';return}
  if($('fWa').value.trim()&&wa.length<12){$('fMsg').textContent='Confira o WhatsApp: use DDD e número, por exemplo (48) 99999-9999.';return}
  const lt=$('fLoc').value.trim(),loc=lt?parseLoc(lt):null;
  if(lt&&!loc){$('fMsg').textContent='Não entendi a localização. Cole o link completo do Google Maps (o que tem @-27,… no endereço) ou as coordenadas, como -27.6059, -48.6284. Links curtos (maps.app.goo.gl) não trazem as coordenadas.';return}
  const old=clients[editing],now=Date.now();
  const pid=old?old.pid:(byId[editing]?editing:'');
  const r=pid?byId[pid]:null;
  clients[editing]={...(old||{}),id:editing,pid,emp:$('fEmp').value.trim(),nome:$('fNome').value.trim(),wa,end:$('fEnd').value.trim(),obs:$('fObs').value.trim(),
    razao:$('fRazao').value.trim(),doc:$('fDoc').value.trim(),email:$('fEmail').value.trim(),tipo:$('fTipo').value,prazo:+$('fPrazo').value||0,
    la:loc?loc.la:lt===''&&!r?null:r?r.la:(old&&old.la),lo:loc?loc.lo:lt===''&&!r?null:r?r.lo:(old&&old.lo),added:old?old.added:now,
    last:old?old.last:($('fFirst').value==='now'?now-every*DAY:now),hist:old?old.hist||[]:[],upd:now};
  if(!old)clients[editing].first=clients[editing].last;
  const id=editing,back=cliReturn;
  saveCli();closeForm();if(route)renderRoute(false);if($('cq').value)cfind();
  if(back&&pf){pf.cli=id;const s=$('pfCli');if(s){s.innerHTML=cliOptions(id)}}
}
function renderClients(){
  const list0=Object.values(clients);
  const due=list0.filter(c=>left(c)<=0);
  if(view!=='clientes')return;
  const q=un($('cliq').value.trim()),o=$('clio').value;
  let list=list0.filter(c=>!q||un([c.emp,c.razao,c.nome,c.end,c.wa,c.doc].join(' ')).includes(q));
  const st={};for(const c of list)st[c.id]=cliStats(c.id);
  list.sort(o==='nome'?(a,b)=>a.emp.localeCompare(b.emp,'pt'):o==='saldo'?(a,b)=>st[b.id].saldo-st[a.id].saldo:(a,b)=>dueAt(a)-dueAt(b));
  $('clist').innerHTML=list.length?list.map(c=>{const l=left(c),s=st[c.id];
    const when=l<0?`<span class="late">Mensagem de estoque atrasada ${-l} ${-l===1?'dia':'dias'}</span>`:l===0?'<span class="late">Mensagem de estoque hoje</span>':`Próxima mensagem em ${l} ${l===1?'dia':'dias'} (${fmtD(dueAt(c))})`;
    const sent=(c.hist||[]).length?` · última enviada em ${fmtD(c.hist[c.hist.length-1])}`:'';
    return `<li><div class="lh"><div class="nm">${esc(c.emp)}</div>${s.saldo?`<div class="v">${brl(s.saldo)}<div class="meta">a receber</div></div>`:''}</div>
<div class="meta">${c.nome?esc(c.nome)+' · ':''}${c.wa?'+'+esc(c.wa):'sem WhatsApp'}${c.end?' · '+esc(c.end):''}</div>
${s.cons?`<div class="meta">Em consignação: ${brl(s.cons)}</div>`:''}
<div class="meta">${when}${sent}</div>${c.obs?`<div class="meta">${esc(c.obs)}</div>`:''}
<div class="acts"><button class="sm red" data-a="novoPedidoC" data-id="${esc(c.id)}">Novo pedido</button>${c.wa?`<a class="btn ${l<=0?'main':''}" data-cm="${esc(c.id)}" href="${esc(waLink(c))}" target="_blank" rel="noopener">Mensagem de estoque</a>`:''}
${(c.hist||[]).length?`<button data-cu="${esc(c.id)}">Desfazer envio</button>`:''}
${c.la!=null?`<a class="btn" href="https://waze.com/ul?ll=${c.la},${c.lo}&navigate=yes" target="_blank" rel="noopener">Waze</a>`:''}
<button data-ce="${esc(c.id)}">Editar</button></div></li>`}).join(''):`<li class="empty">${list0.length?'Nenhum cliente com esse filtro.':'Nenhum cliente cadastrado ainda. Busque no mapeamento acima ou toque em Novo cliente.'}</li>`;
}

/* =================================================================
   ROTA (herdado do app Rota de visitas)
   ================================================================= */
const CAT=[['Suplementos','#e6261f'],['Produtos naturais','#00a05a'],['Academia','#0a5cff'],['Studio','#8a4dff'],['Funcional','#d99a00'],['Crossfit','#ff6a13'],['Salão de beleza','#e0368c'],['Barbearia','#8b5a2b'],['Quadra esportiva','#0097a7']];
const COL=Object.fromEntries(CAT);
let D=[],byId={};
const st=Object.assign({mode:'B',city:'Florianópolis',bairros:[],cats:CAT.map(c=>c[0]),start:null,tel:false,list:false,vis:true,cli:false,lim:'20'},LS.get('st',{}));
let visited=LS.get('vis',{}),notes=LS.get('notes',{}),route=LS.get('route',null);
const save=()=>LS.set('st',st);
const bkey=r=>r.ci+'|'+r.b;
function dist(a,b){const x=(b[1]-a[1])*Math.cos((a[0]+b[0])/2*Math.PI/180)*111.32,y=(b[0]-a[0])*110.57;return Math.hypot(x,y)}
const P_=r=>[r.la,r.lo];
const okR=r=>(!st.tel||r.t||r.w)&&(!st.list||r.l)&&(!st.vis||!visited[r.p])&&(!st.cli||!clients[r.p]);
function pool(){return D.filter(r=>st.cats.includes(r.c)&&okR(r)&&(st.mode==='P'||st.bairros.includes(bkey(r))))}
function renderCity(){
  const cnt={};for(const r of D)cnt[r.ci]=(cnt[r.ci]||0)+1;
  const cities=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]);
  $('city').innerHTML=cities.map(c=>`<option ${c===st.city?'selected':''}>${esc(c)}</option>`).join('');
}
function renderBairros(){
  const q=un($('bq').value.trim());const cnt={};
  for(const r of D)if(st.cats.includes(r.c)&&okR(r))cnt[bkey(r)]=(cnt[bkey(r)]||0)+1;
  const all=[...new Set(D.map(bkey))].filter(k=>q?un(k).includes(q):k.startsWith(st.city+'|')).sort((a,b)=>a.localeCompare(b,'pt'));
  let last='';
  $('blist').innerHTML=all.map(k=>{const [c,b]=k.split('|');const h=q&&c!==last?`<h3>${esc(c)}</h3>`:'';last=c;
    return h+`<label class="ck"><input type="checkbox" data-k="${esc(k)}" ${st.bairros.includes(k)?'checked':''}><span>${esc(b)}</span><small class="meta">${cnt[k]||0}</small></label>`}).join('')||'<p class="hint">Nenhum bairro com esse nome.</p>';
  $('bsel').innerHTML=st.bairros.map(k=>`<button class="chip" aria-pressed="true" data-rm="${esc(k)}">${esc(k.split('|')[1])} <small>${esc(k.split('|')[0])}</small> ✕</button>`).join('');
}
function renderCats(){
  const base=D.filter(r=>okR(r)&&(st.mode==='P'||!st.bairros.length||st.bairros.includes(bkey(r))));
  $('cats').innerHTML=CAT.map(([c,col])=>`<button class="chip" data-c="${esc(c)}" aria-pressed="${st.cats.includes(c)}"><i style="background:${col}"></i>${esc(c)} <small>${base.filter(r=>r.c===c).length}</small></button>`).join('')+
  `<button class="chip" id="callall">Todos</button><button class="chip" id="cstore">Só lojas</button>`;
}
function renderStart(){const s=st.start;
  $('startbox').innerHTML=s?`<span><b>Partida:</b> ${esc(s.label)}</span><button class="chip" id="srm">Tirar</button>`:`<span><b>Partida:</b> sem ponto fixo. A rota começa pelo ponto que deixa o trajeto mais curto, e o Maps sai de onde você estiver.</span>`}
function renderAvail(){const n=pool().length;$('avail').textContent=st.mode==='B'&&!st.bairros.length?'Escolha pelo menos um bairro.':`${n} lugares disponíveis com esses filtros.`}
function renderRotaAll(){renderBairros();renderCats();renderStart();renderAvail();
  $('mB').setAttribute('aria-pressed',st.mode==='B');$('mP').setAttribute('aria-pressed',st.mode==='P');
  $('pB').classList.toggle('hide',st.mode!=='B');$('pP').classList.toggle('hide',st.mode!=='P');
  $('fTel').checked=st.tel;$('fList').checked=st.list;$('fVis').checked=st.vis;$('fCli').checked=st.cli;$('lim').value=st.lim}
function pathLen(o,M){let s=0;for(let i=1;i<o.length;i++)s+=M[o[i-1]][o[i]];return s}
function nn(start,n,M){const used=new Array(n).fill(false),o=[start];used[start]=true;for(let k=1;k<n;k++){const a=o[o.length-1];let b=-1,bd=1e9;for(let j=0;j<n;j++)if(!used[j]&&M[a][j]<bd){bd=M[a][j];b=j}used[b]=true;o.push(b)}return o}
function twoOpt(o,M,fixFirst){let imp=true,guard=0;const n=o.length;
  while(imp&&guard++<60){imp=false;
    for(let i=fixFirst?1:0;i<n-1;i++)for(let k=i+1;k<n;k++){
      const a=i>0?o[i-1]:-1,b=o[i],c=o[k],d=k<n-1?o[k+1]:-1;
      const before=(a<0?0:M[a][b])+(d<0?0:M[c][d]),after=(a<0?0:M[a][c])+(d<0?0:M[b][d]);
      if(after<before-1e-9){let x=i,y=k;while(x<y){[o[x],o[y]]=[o[y],o[x]];x++;y--}imp=true}}}
  return o}
function optimise(pts,startPt){
  const nodes=startPt?[startPt,...pts.map(P_)]:pts.map(P_),n=nodes.length;
  if(!n)return{order:[],km:0};
  const M=nodes.map(a=>nodes.map(b=>dist(a,b)));
  let best=null,bl=1e9;
  const tries=startPt?[0]:(n<=80?[...Array(n).keys()]:[...Array(40)].map((_,i)=>Math.floor(i*n/40)));
  for(const s of tries){const o=twoOpt(nn(s,n,M),M,!!startPt),l=pathLen(o,M);if(l<bl){bl=l;best=o}}
  const order=startPt?best.slice(1).map(i=>i-1):best;
  return{order:order.map(i=>pts[i]),km:bl*1.35};
}
function build(){
  let c=pool();
  if(st.mode==='B'&&!st.bairros.length){$('avail').textContent='Escolha pelo menos um bairro antes de montar a rota.';return}
  if(st.mode==='P'&&!st.start){$('geomsg').classList.remove('hide');$('geomsg').textContent='Para "Perto de mim", defina o ponto de partida: use sua localização, cole as coordenadas ou escolha um lugar.';$('geo').scrollIntoView({block:'center'});return}
  if(!c.length){$('avail').textContent='Nenhum lugar com esses filtros.';return}
  const lim=+st.lim;
  if(c.length>lim){let ref=st.start?[st.start.la,st.start.lo]:null;
    if(!ref)ref=[c.reduce((s,r)=>s+r.la,0)/c.length,c.reduce((s,r)=>s+r.lo,0)/c.length];
    c=c.map(r=>[dist(ref,P_(r)),r]).sort((a,b)=>a[0]-b[0]).slice(0,lim).map(x=>x[1])}
  const sp=st.start?[st.start.la,st.start.lo]:null;
  const {order,km}=optimise(c,sp);
  route={ids:order.map(r=>r.p),km,start:st.start,at:Date.now()};
  LS.set('route',route);renderRoute(true);
}
function mapsLink(stops,origin){
  const u=new URL('https://www.google.com/maps/dir/');u.searchParams.set('api','1');
  if(origin)u.searchParams.set('origin',origin.la+','+origin.lo);
  const d=stops[stops.length-1],w=stops.slice(0,-1);
  u.searchParams.set('destination',d.la+','+d.lo);if(d.p)u.searchParams.set('destination_place_id',d.p);
  if(w.length){u.searchParams.set('waypoints',w.map(r=>r.la+','+r.lo).join('|'));if(w.every(r=>r.p))u.searchParams.set('waypoint_place_ids',w.map(r=>r.p).join('|'))}
  u.searchParams.set('travelmode','driving');return u.href;
}
function legs(stops){
  const MAXS=10,nl=Math.ceil(stops.length/MAXS),L=[];let off=0;
  for(let i=0;i<nl;i++){const sz=Math.ceil((stops.length-off)/(nl-i));L.push({from:off,g:stops.slice(off,off+sz)});off+=sz}
  return L.map(({from,g},i)=>`<a class="btn ${i===0?'main':''}" href="${esc(mapsLink(g))}" target="_blank" rel="noopener">${nl===1?'Abrir rota no Maps':`Maps: paradas ${from+1} a ${from+g.length}`}</a>`).join('')+(nl>1?`<p class="hint" style="flex-basis:100%;margin:0">O Google Maps aceita até 10 paradas por navegação, então a rota vai em ${nl} partes. Ao chegar na última parada de uma parte, toque na próxima.</p>`:'');
}
const placeLink=r=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.n+' '+r.ci)}&query_place_id=${encodeURIComponent(r.p)}`;
const wazeLink=r=>`https://waze.com/ul?ll=${r.la},${r.lo}&navigate=yes`;
function renderRoute(scroll){
  if(!route)return;
  const stops=route.ids.map(id=>byId[id]).filter(Boolean);
  if(!stops.length)return;
  $('out').classList.remove('hide');
  const done=stops.filter(r=>visited[r.p]).length;const bs=[...new Set(stops.map(r=>r.b))];
  $('sum').innerHTML=`<div><strong>${stops.length}</strong>paradas</div><div><strong>~${Math.round(route.km)} km</strong>estimados</div><div><strong>${done}</strong>visitadas</div><div><strong>${bs.length}</strong>${bs.length>1?'bairros':'bairro'}</div>`;
  $('legs').innerHTML=legs(stops);
  $('stops').innerHTML=stops.map((r,i)=>{const v=!!visited[r.p];const ph=r.t||r.w;const cl=clients[r.p];
    return `<li class="stop ${v?'done':''}" id="s${i}"><b>${i+1}</b><div>
<div class="nm">${esc(r.n)}</div>
<div class="meta"><span class="tag" style="background:${COL[r.c]||'#555'}">${esc(r.c)}</span>${esc(r.b)}${r.bx?' (aprox.)':''} · ${esc(r.ci)}${r.r?` · nota ${esc(r.r)}${r.rv?` (${esc(r.rv)})`:''}`:''}${r.l?' · <b>na sua lista</b>':''}</div>
${r.a?`<div class="meta">${esc(r.a)}</div>`:''}${ph?`<div class="meta">Telefone: ${esc(r.t||('+'+String(r.w).replace(/^\+/,'')))}</div>`:''}${r.o?`<div class="meta">Sua obs.: ${esc(r.o)}</div>`:''}
<div class="acts">
<a class="btn" href="${esc(placeLink(r))}" target="_blank" rel="noopener">Maps</a>
<a class="btn" href="${esc(wazeLink(r))}" target="_blank" rel="noopener">Waze</a>
${r.w?`<a class="btn" href="${esc(waUrl(r.w))}" target="_blank" rel="noopener">WhatsApp</a>`:''}
<button data-v="${esc(r.p)}" aria-pressed="${v}">${v?'Visitado ✓':'Marcar visitado'}</button>
<button data-cli="${esc(r.p)}" aria-pressed="${!!cl}">${cl?'Cliente ✓':'Cliente'}</button>
${cl?`<button data-a="novoPedidoC" data-id="${esc(r.p)}" class="red">Pedido</button>`:''}
<button data-x="${esc(r.p)}">Tirar da rota</button>
</div>
<input class="note" data-n="${esc(r.p)}" placeholder="Anotação da visita" value="${esc(notes[r.p]||'')}" aria-label="Anotação da visita">
</div></li>`}).join('');
  if(view==='rota')drawMap(stops);
  if(scroll)$('out').scrollIntoView({behavior:'smooth'});
}
function drawMap(stops){
  const svgE=$('map');if(!stops.length)return;const W=svgE.clientWidth||360,H=svgE.clientHeight||400;svgE.setAttribute('viewBox',`0 0 ${W} ${H}`);
  const pts=stops.map(P_);if(route.start)pts.push([route.start.la,route.start.lo]);
  const a0=Math.min(...pts.map(p=>p[0])),a1=Math.max(...pts.map(p=>p[0])),o0=Math.min(...pts.map(p=>p[1])),o1=Math.max(...pts.map(p=>p[1]));
  const k=Math.cos(((a0+a1)/2)*Math.PI/180);
  const dx=(o1-o0)*k||.01,dy=(a1-a0)||.01;const pad=34,s=Math.min((W-2*pad)/dx,(H-2*pad)/dy);
  const cx=(o0+o1)/2,cy=(a0+a1)/2;
  const X=lo=>W/2+(lo-cx)*k*s,Y=la=>H/2-(la-cy)*s;
  const bg=D.filter(r=>{const x=X(r.lo),y=Y(r.la);return x>-5&&x<W+5&&y>-5&&y<H+5}).map(r=>`<circle cx="${X(r.lo).toFixed(1)}" cy="${Y(r.la).toFixed(1)}" r="2" fill="currentColor" opacity=".18"/>`).join('');
  const line=stops.map(r=>`${X(r.lo).toFixed(1)},${Y(r.la).toFixed(1)}`);
  if(route.start)line.unshift(`${X(route.start.lo).toFixed(1)},${Y(route.start.la).toFixed(1)}`);
  const st0=route.start?`<rect x="${X(route.start.lo)-9}" y="${Y(route.start.la)-9}" width="18" height="18" rx="4" fill="var(--red)" stroke="var(--bg)" stroke-width="3"/>`:'';
  const dots=stops.map((r,i)=>{const x=X(r.lo),y=Y(r.la),v=visited[r.p];return `<g data-go="${i}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="11" fill="${v?'var(--ink)':'var(--bg)'}" stroke="${COL[r.c]||'#555'}" stroke-width="4"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="11" font-weight="800" fill="${v?'var(--bg)':'var(--ink)'}">${i+1}</text></g>`}).join('');
  svgE.innerHTML=`<g style="color:var(--ink)">${bg}</g><polyline points="${line.join(' ')}" fill="none" stroke="var(--ink)" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>${st0}${dots}`;
}
function copyText(){
  const stops=route.ids.map(id=>byId[id]).filter(Boolean);
  const t='Rota de visitas\n'+stops.map((r,i)=>`${i+1}. ${r.n} (${r.c}) - ${r.b}, ${r.ci}${r.a?'\n   '+r.a:''}${r.t?'\n   Tel: '+r.t:''}${visited[r.p]?'\n   VISITADO':''}${notes[r.p]?'\n   Obs: '+notes[r.p]:''}`).join('\n');
  copy(t,$('cmsg'),'Lista copiada. Cole no WhatsApp ou nas suas notas.');
}
function parseLoc(t){t=String(t||'').trim();if(!t)return null;let m=t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)||t.match(/[?&](?:q|query|ll|destination|center)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i);
  if(m)return parseCoord(m[1]+', '+m[2]);return parseCoord(t)}
/* ---------- busca no Google (Places) ---------- */
const gKey=()=>String((CFG.googleKey||'').trim()||LS.get('gkey','')||'').trim();
let gLoad=null,gFound={};
function gLib(){
  if(window.google&&google.maps&&google.maps.importLibrary)return google.maps.importLibrary('places');
  if(!gLoad)gLoad=new Promise((ok,bad)=>{const cb='__ybG'+Date.now();window[cb]=()=>{ok();delete window[cb]};
    window.gm_authFailure=()=>bad(new Error('A chave do Google foi recusada. Confira se ela libera este site e as APIs Maps JavaScript e Places (New).'));
    const s=document.createElement('script');s.async=true;s.src=`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(gKey())}&v=weekly&libraries=places&language=pt-BR&region=BR&loading=async&callback=${cb}`;
    s.onerror=()=>{gLoad=null;bad(new Error('Não consegui carregar o Google agora. Confira a internet.'))};document.head.appendChild(s)});
  return gLoad.then(()=>google.maps.importLibrary('places'));
}
async function gSearch(q){
  const out=$('gres');if(!out)return;out.innerHTML='<p class="hint">Buscando no Google…</p>';
  try{
    const lib=await gLib();
    const {places}=await lib.Place.searchByText({textQuery:q+(/(florian|s[aã]o jos|palho|bigua|santo amaro|sc\b)/i.test(q)?'':' Grande Florianópolis SC'),
      fields:['id','displayName','formattedAddress','addressComponents','location','nationalPhoneNumber','internationalPhoneNumber','rating','userRatingCount','websiteURI','businessStatus'],
      locationBias:{center:{lat:-27.6,lng:-48.6},radius:50000},maxResultCount:6,language:'pt-BR',region:'br'});
    gFound={};
    if(!places||!places.length){out.innerHTML='<p class="hint">O Google não achou nada com esse nome. Tente outra grafia ou junte o bairro.</p>';return}
    out.innerHTML='<ul class="list">'+places.map(p=>{const comp=t=>((p.addressComponents||[]).find(c=>(c.types||[]).includes(t))||{}).longText||'';
      const g={id:p.id,n:p.displayName||'',a:p.formattedAddress||'',b:comp('sublocality_level_1')||comp('sublocality'),ci:comp('administrative_area_level_2'),tel:p.nationalPhoneNumber||p.internationalPhoneNumber||'',
        la:p.location?+(+p.location.lat()).toFixed(6):null,lo:p.location?+(+p.location.lng()).toFixed(6):null,r:p.rating||'',rv:p.userRatingCount||'',site:p.websiteURI||'',fechado:p.businessStatus&&p.businessStatus!=='OPERATIONAL'};
      gFound[g.id]=g;
      return `<li><div class="nm">${esc(g.n)}</div><div class="meta">${esc(g.a)}</div><div class="meta">${g.tel?esc(g.tel):'sem telefone no Google'}${g.r?` · nota ${esc(String(g.r).replace('.',','))}${g.rv?' ('+esc(g.rv)+')':''}`:''}${g.fechado?' · <span class="late">marcado como fechado</span>':''}</div>
<div class="acts"><button class="sm red" data-a="gCli" data-id="${esc(g.id)}">Cadastrar como cliente</button><a class="btn sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(g.n)}&query_place_id=${encodeURIComponent(g.id)}" target="_blank" rel="noopener">Ver no Maps</a></div></li>`}).join('')+'</ul>';
  }catch(e){out.innerHTML=`<p class="msg warn">${esc((e&&e.message)||'Não consegui buscar no Google agora.')}</p>`;console.warn(e)}
}
function gCli(id){
  const g=gFound[id];if(!g)return;
  openForm(null,null);editing='g'+id;
  $('fEmp').value=g.n;$('fWa').value=normW(g.tel);
  $('fEnd').value=g.a;
  $('fLoc').value=g.la!=null?`${g.la.toFixed(6)}, ${g.lo.toFixed(6)}`:'';
  $('fObs').value=g.site?'Site: '+g.site:'';
}
function renderGKey(){const e=$('gkeyst');if(!e)return;const c=(CFG.googleKey||'').trim(),l=LS.get('gkey','');
  e.textContent=c?'Chave do Google configurada no site (config.js).':l?(sbUser?'Chave do Google salva na sua conta: vale em todo aparelho em que você entrar.':'Chave do Google salva neste aparelho. Entre na sua conta para ela valer nos outros aparelhos.'):'Sem chave do Google: o botão abre a busca no Google.';
  $('gkeyRm').classList.toggle('hide',!l)}
function setStart(s){st.start=s;save();renderStart();renderAvail()}
function parseCoord(t){const m=String(t).match(/(-?\d{1,2}\.\d+)\s*[, ]\s*(-?\d{1,3}\.\d+)/);if(!m)return null;let la=+m[1],lo=+m[2];if(Math.abs(la)>Math.abs(lo))[la,lo]=[lo,la];if(la<-29||la>-26||lo<-50||lo>-47)return null;return{la,lo}}
function pfind(){const q=un($('pq').value.trim());if(q.length<2){$('pres').classList.add('hide');return}
  const m=D.filter(r=>un(r.n).includes(q)).slice(0,8);
  $('pres').classList.toggle('hide',!m.length);
  $('pres').innerHTML=m.map(r=>`<button data-s="${esc(r.p)}">${esc(r.n)} <small class="meta">· ${esc(r.b)}, ${esc(r.ci)}</small></button>`).join('')}
function cfind(){const raw=$('cq').value.trim(),q=un(raw),dg=raw.replace(/\D/g,'');
  if(q.length<2){$('cres').innerHTML='';$('cqn').classList.add('hide');return}
  if(!D.length){$('cqn').classList.remove('hide');$('cqn').textContent='Carregando o mapeamento…';return}
  const tk=q.split(/\s+/).filter(Boolean);
  const m=D.filter(r=>{if(dg.length>=4&&(String(r.t||'').replace(/\D/g,'').includes(dg)||String(r.w||'').replace(/\D/g,'').includes(dg)))return true;
    const h=un([r.n,r.b,r.ci,r.a,r.c].join(' '));return tk.every(t=>h.includes(t))});
  m.sort((a,b)=>(un(a.n).startsWith(tk[0])?0:1)-(un(b.n).startsWith(tk[0])?0:1));
  const show=m.slice(0,20);
  $('cqn').classList.remove('hide');$('cqn').textContent=m.length?(m.length>20?`${m.length} encontrados. Mostrando os 20 primeiros; escreva mais para filtrar.`:`${m.length} ${m.length===1?'encontrado':'encontrados'}.`):'Não está no mapeamento.';
  const gq=encodeURIComponent(raw+(/(florian|s[aã]o jos|palho|bigua|santo amaro|sc\b)/i.test(raw)?'':' Grande Florianópolis SC'));
  const hasG=!!gKey();
  const gm=`<li id="gbox"><div class="${m.length?'meta':'nm'}">${m.length?'Não achou o que procurava?':'Procurar “'+esc(raw)+'” no Google'}</div>${m.length?'':`<div class="meta">${hasG?'Busca no Google o nome na Grande Florianópolis e traz endereço, telefone e localização para o cadastro.':'Para trazer os dados do Google direto para o cadastro, falta colocar a chave do Google em Conta. Por enquanto, este botão abre a busca no Google.'}</div>`}
<div class="acts">${hasG?`<button class="${m.length?'sm':'main'}" data-a="gSearch" data-q="${esc(raw)}">Buscar no Google</button>`:`<a class="btn ${m.length?'sm':'main'}" href="https://www.google.com/search?q=${gq}" target="_blank" rel="noopener">Buscar no Google</a>`}<button class="${m.length?'sm':''}" data-a="cliNome" data-q="${esc(raw)}">Cadastrar como cliente</button></div><div id="gres"></div></li>`;
  $('cres').innerHTML=show.map(r=>{const ph=r.w||r.t;return `<li><div class="nm">${esc(r.n)}</div>
<div class="meta">${esc(r.c||'')}${r.c?' · ':''}${esc(r.b)} · ${esc(r.ci)}${ph?' · '+esc(ph):''}</div>${r.a?`<div class="meta">${esc(r.a)}</div>`:''}
<div class="acts"><button data-cli="${esc(r.p)}" aria-pressed="${!!clients[r.p]}">${clients[r.p]?'Cliente ✓':'Cadastrar cliente'}</button>
<a class="btn" href="${esc(placeLink(r))}" target="_blank" rel="noopener">Maps</a></div></li>`}).join('')+gm}

/* =================================================================
   EVENTOS
   ================================================================= */
document.addEventListener('click',e=>{
  if(e.target===$('sheet')){$('sheet').classList.add('hide');return}
  const t=e.target.closest('button,a,[data-go]');if(!t)return;
  if(t.tagName==='A'&&(t.getAttribute('href')||'').startsWith('intent:')){e.preventDefault();const h=t.getAttribute('href');setTimeout(()=>{location.href=h},0)}
  const A=t.dataset.a;
  if(A){e.preventDefault();const id=t.dataset.id;
    switch(A){
    case'closeM':closeM();return;
    case'novoPedido':novoPedido();return;
    case'gSearch':gSearch(t.dataset.q||'');return;
    case'gCli':gCli(id);return;
    case'gKeySave':{const v=$('gkeyIn').value.trim();if(!v){$('gkeyst').textContent='Cole a chave no campo antes de salvar.';return}LS.set('gkey',v);LS.set('gkeyupd',Date.now());$('gkeyIn').value='';gLoad=null;queueSync();renderGKey();if($('cq').value)cfind();return}
    case'gKeyRm':LS.set('gkey','');LS.set('gkeyupd',Date.now());gLoad=null;queueSync();renderGKey();if($('cq').value)cfind();return;
    case'cliNome':openForm(null,null);$('fEmp').value=t.dataset.q||'';return;
    case'novoPedidoC':novoPedido(id);return;
    case'verPed':verPedido(id,t.dataset.p);return;
    case'editPed':editPedido(id);return;
    case'pfAdd':pf.itens.push({prod:'',q:12,p:''});renderPfItems();const s=document.querySelectorAll('[data-k=prod]');if(s.length)s[s.length-1].focus();return;
    case'pfRm':pf.itens.splice(+t.dataset.i,1);renderPfItems();return;
    case'pfCx':{const it=pf.itens[+t.dataset.i],x=prod(it.prod);if(x){it.q=(+it.q||0)+(+x.cx||1);renderPfItems()}return}
    case'pfNovoCli':cliReturn=true;openForm(null,null);cliReturn=true;return;
    case'pPanel':renderPanel(db.pedidos[id],t.dataset.p);return;
    case'pPanelX':$('pPanel').innerHTML='';mState.panel=null;return;
    case'pConf':{const p={...db.pedidos[id],status:'confirmado'};put('pedidos',p);return}
    case'pCancel':{if(!twoStep(t,'Confirmar cancelamento'))return;const p={...db.pedidos[id],status:'cancelado'};put('pedidos',p);return}
    case'pDel':{if(!twoStep(t,'Confirmar: apagar'))return;delDoc('pedidos',id);closeM();return}
    case'pagRm':{if(!twoStep(t,'Confirmar'))return;const p={...db.pedidos[id]};p.pags=(p.pags||[]).filter(x=>x.id!==t.dataset.x);put('pedidos',p);return}
    case'acRm':{if(!twoStep(t,'Confirmar'))return;const p={...db.pedidos[id]};p.acertos=(p.acertos||[]).filter(x=>x.id!==t.dataset.x);p.nfs=(p.nfs||[]).filter(n=>n.ref!==t.dataset.x);put('pedidos',p);return}
    case'nfRm':{if(!twoStep(t,'Confirmar'))return;const p={...db.pedidos[id]};p.nfs=(p.nfs||[]).filter(x=>x.id!==t.dataset.x);put('pedidos',p);return}
    case'acTudoV':case'acTudoD':{const fm=document.querySelector('[data-form=acerto]');const p=db.pedidos[mState.id];for(const x of emMaos(p)){fm.elements['v_'+x.prod].value=A==='acTudoV'?x.q:0;fm.elements['d_'+x.prod].value=A==='acTudoD'?x.q:0}acTot();return}
    case'axCopy':{const p=db.pedidos[id];const out=$('pvMsg')||$('csvmsg');copy(axText(p,t.dataset.ac||''),out,'Dados copiados. Cole no Automax ou nas suas notas.');if(out===$('csvmsg'))toast('Dados do pedido #'+p.num+' copiados.');return}
    case'axMark':{const p={...db.pedidos[id]};p.ax={lanc:fat(p),data:today()};put('pedidos',p);return}
    case'axUnmark':{const p={...db.pedidos[id]};p.ax=null;put('pedidos',p);return}
    case'rotaEnt':rotaEnt();return;
    case'entrada':entradaForm();return;
    case'contagem':contagemForm();return;
    case'xml':xmlForm();return;
    case'movRm':{if(!twoStep(t,'Confirmar'))return;delDoc('movs',id);return}
    case'movsProd':{const M=live('movs').filter(m=>m.prod===id).sort((a,b)=>(b.data||'').localeCompare(a.data||''));
      const ped=live('pedidos').filter(p=>(p.itens||[]).some(i=>i.prod===id)&&(p.status==='entregue'||p.status==='confirmado')).sort((a,b)=>(b.data||'').localeCompare(a.data||'')).slice(0,30);
      openM(`<div>${mHead(esc(prodName(id)))}<h3>Entradas e ajustes</h3><div class="tw"><table class="t">${movRows(M)}</table></div><h3>Pedidos</h3><ul class="list">${ped.map(p=>`<li>#${p.num} · ${esc(cliName(p))} · ${dmy(p.entData||p.data)} · ${(p.itens.find(i=>i.prod===id)||{}).q} un · ${STATUS[p.status]}${p.tipo==='consig'?' (consignado)':''}</li>`).join('')||'<li class="empty">Nenhum.</li>'}</ul></div>`,{kind:'movs'});return}
    case'novoProd':prodForm();return;
    case'editProd':prodForm(id);return;
    case'catalogo':trazerCatalogo();return;
    case'csvPed':csvPedidos();return;
    case'csvCli':csvClientes();return;
    }
    return;
  }
  if(t.id==='moreb'){$('sheet').classList.toggle('hide');return}
  if(t.closest('#sheet')&&t.tagName==='A'){$('sheet').classList.add('hide')}
  if(t.dataset.pfF){pedF=t.dataset.pfF;renderPedidos();return}
  if(t.dataset.rf){recF=t.dataset.rf;renderReceber();return}
  if(t.dataset.pft){pf.tipo=t.dataset.pft;document.querySelectorAll('[data-pft]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pft===pf.tipo));
    $('pfVendaX').classList.toggle('hide',pf.tipo==='consig');$('pfCondL').classList.toggle('hide',pf.tipo==='consig');$('pfPrazoL').classList.toggle('hide',pf.tipo!=='consig');$('pfVencL').classList.toggle('hide',!(pf.tipo==='venda'&&pf.cond==='data'));pfTipoHint();pfTotal();return}
  if(t.dataset.cm){const c=clients[t.dataset.cm];if(c){c.hist=[...(c.hist||[]),Date.now()];c.last=Date.now();c.upd=Date.now();setTimeout(saveCli,300)}return}
  if(t.dataset.cu){const c=clients[t.dataset.cu];if(c&&c.hist.length){c.hist.pop();c.last=c.hist.length?c.hist[c.hist.length-1]:(c.first??c.added);c.upd=Date.now();saveCli()}return}
  if(t.dataset.ce){openForm(t.dataset.ce);return}
  if(t.dataset.cli){clients[t.dataset.cli]?openForm(t.dataset.cli):openForm(null,t.dataset.cli);return}
  if(t.id==='newcli'){openForm(null,null);return}
  if(t.id==='acSync'){sync();return}
  if(t.id==='lsClear'){if(!twoStep(t,'Confirmar: apagar')){$('lsMsg').textContent=dirty.size?`Há ${dirty.size} alteração(ões) deste aparelho que ainda não subiram e serão perdidas. Toque de novo para confirmar.`:'Toque de novo para confirmar. Nada é enviado para a conta.';return}
    try{if(sb&&sbUser)sb.auth.signOut().catch(()=>{})}catch(e){}
    sbUser=null;dirty.clear();
    try{const ks=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('rv_'))ks.push(k)}ks.forEach(k=>localStorage.removeItem(k))}catch(e){}
    location.reload();return}
  if(t.id==='acOut'){if(!twoStep(t,'Confirmar saída')){$('acMsg').textContent='Ao sair, os dados saem deste aparelho e continuam salvos online.';return}
    if(dirty.size){$('acMsg').textContent='Ainda há alterações que não subiram. Toque em Atualizar agora antes de sair.';return}
    sb.auth.signOut().catch(()=>{});sbUser=null;clients={};synced={};LS.set('gkey','');LS.set('gkeyupd',0);gLoad=null;LS.set('clients',clients);LS.set('csync',synced);for(const c of COLS)db[c]={};cursor='';LS.set('cur','');persist();renderAllViews();if(route)renderRoute(false);acctUI();$('acMsg').textContent='Você saiu. Entre de novo para ver os dados.';return}
  if(t.id==='fCancel'){closeForm();return}
  if(t.id==='fDel'){if(!twoStep(t,'Confirmar remoção'))return;delete clients[editing];saveCli();closeForm();if(route)renderRoute(false);if($('cq').value)cfind();return}
  if(t.id==='tplbtn'){$('tplbox').classList.toggle('hide');return}
  if(t.id==='bkcopy'){const txt=JSON.stringify({v:2,clients,tpl,every,db}),n=Object.keys(clients).length,np=live('pedidos').length;$('bkin').value=txt;
    const fb=()=>{$('bkin').focus();$('bkin').select();$('bkmsg').textContent=`O backup (${n} clientes, ${np} pedidos) está no campo abaixo. Segure nele, escolha Selecionar tudo e copie.`};
    try{navigator.clipboard.writeText(txt).then(()=>$('bkmsg').textContent=`Backup copiado: ${n} clientes e ${np} pedidos. Ele também está no campo abaixo.`,fb)}catch(err){fb()}return}
  if(t.id==='bkrest'){try{const b=JSON.parse($('bkin').value);if(!b||typeof b.clients!=='object')throw 0;const now=Date.now();
      for(const k in b.clients)clients[k]={...b.clients[k],upd:now};if(b.tpl)tpl=b.tpl;if(b.every)every=+b.every;LS.set('tpl',tpl);LS.set('every',every);cfgUpd=now;LS.set('cfgupd',cfgUpd);
      if(b.db)for(const c of COLS)for(const id in (b.db[c]||{})){const d=b.db[c][id];if(!db[c][id]||(d.upd||0)>(db[c][id].upd||0)){db[c][id]={...d,upd:now};dirty.add(c+':'+id)}}
      persist();saveCli();$('tpl').value=tpl;$('every').value=String(every);$('bkmsg').textContent=`Restaurado: ${Object.keys(b.clients).length} clientes${b.db?', '+Object.keys(b.db.pedidos||{}).length+' pedidos':''}.`}
    catch(err){$('bkmsg').textContent='Esse texto não é um backup válido.'}return}
  if(t.id==='mB'||t.id==='mP'){st.mode=t.id==='mB'?'B':'P';save();renderRotaAll();return}
  if(t.dataset.rm){st.bairros=st.bairros.filter(k=>k!==t.dataset.rm);save();renderRotaAll();return}
  if(t.dataset.c){const c=t.dataset.c;st.cats=st.cats.includes(c)?st.cats.filter(x=>x!==c):[...st.cats,c];save();renderRotaAll();return}
  if(t.id==='callall'){st.cats=CAT.map(c=>c[0]);save();renderRotaAll();return}
  if(t.id==='cstore'){st.cats=['Suplementos','Produtos naturais'];save();renderRotaAll();return}
  if(t.id==='srm'||t.id==='clr'){setStart(null);return}
  if(t.dataset.s){const r=byId[t.dataset.s];setStart({la:r.la,lo:r.lo,label:r.n+' ('+r.b+')'});$('pres').classList.add('hide');$('pq').value='';return}
  if(t.id==='geo'){const g=$('geomsg');g.classList.remove('hide');g.textContent='Pedindo sua localização…';
    const fail=()=>{g.innerHTML='Esta página não conseguiu ler o GPS. Faça assim: no Google Maps, toque e segure no ponto onde você está; copie os números que aparecem (ex.: -27.5954, -48.5480) e cole no campo abaixo. Ou escolha um lugar da lista como partida.'};
    try{navigator.geolocation.getCurrentPosition(p=>{setStart({la:p.coords.latitude,lo:p.coords.longitude,label:'sua localização atual'});g.textContent='Localização definida.'},fail,{enableHighAccuracy:true,timeout:8000})}catch(err){fail()}
    return}
  if(t.id==='build'){build();return}
  if(t.id==='copy'){copyText();return}
  if(t.id==='rebuild'){if(!route)return;const keep=route.ids.map(id=>byId[id]).filter(r=>r&&!visited[r.p]);if(!keep.length)return;const sp=route.start?[route.start.la,route.start.lo]:null;const {order,km}=optimise(keep,sp);route={...route,ids:order.map(r=>r.p),km};LS.set('route',route);renderRoute(false);return}
  if(t.dataset.v){const p=t.dataset.v;if(visited[p])delete visited[p];else visited[p]=Date.now();LS.set('vis',visited);renderRoute(false);renderAvail();return}
  if(t.dataset.x){route.ids=route.ids.filter(id=>id!==t.dataset.x);LS.set('route',route);renderRoute(false);return}
  if(t.dataset.go){const el=$('s'+t.dataset.go);if(el)el.scrollIntoView({behavior:'smooth',block:'center'});return}
});
document.addEventListener('change',e=>{const t=e.target;
  if(t.dataset.k&&t.closest('#blist')){const k=t.dataset.k;st.bairros=t.checked?[...st.bairros,k]:st.bairros.filter(x=>x!==k);save();renderRotaAll();return}
  if(t.dataset.it!=null&&t.dataset.k==='prod'){const it=pf.itens[+t.dataset.it];it.prod=t.value;const x=prod(t.value);if(x&&x.preco)it.p=dec(x.preco);pf.warn=false;renderPfItems();return}
  if(t.dataset.pf){pf[t.dataset.pf]=t.value;if(t.dataset.pf==='cond')$('pfVencL').classList.toggle('hide',!(pf.tipo==='venda'&&pf.cond==='data'));
    if(t.dataset.pf==='cli'){const c=cliOf(t.value);if(c&&!pf.id){pf.tipo=c.tipo==='consig'?'consig':'venda';if(c.prazo){pf.cond=String(c.prazo);pf.prazo=String(c.prazo)}openPedForm()}}return}
  if(t.id==='xmlFile'){const f=t.files&&t.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{try{xmlData=parseNFe(String(rd.result));for(const it of xmlData.itens)it.match=matchProd(it);renderXml();$('mMsg').textContent=''}catch(err){$('xmlOut').innerHTML='';$('mMsg').textContent=err.message||'Não consegui ler este arquivo.'}};rd.readAsText(f);return}
  if(t.dataset.xi!=null){xmlData.itens[+t.dataset.xi].match=t.value;return}
  if(t.id==='city'){st.city=t.value;$('bq').value='';save();renderBairros();return}
  if(t.id==='fTel'||t.id==='fList'||t.id==='fVis'||t.id==='fCli'){st.tel=$('fTel').checked;st.list=$('fList').checked;st.vis=$('fVis').checked;st.cli=$('fCli').checked;save();renderRotaAll();return}
  if(t.id==='lim'){st.lim=t.value;save();return}
  if(t.id==='waApp'){LS.set('waapp',t.value);renderAllViews();return}
  if(t.id==='every'){every=+t.value;LS.set('every',every);cfgUpd=Date.now();LS.set('cfgupd',cfgUpd);saveCli();return}
  if(t.id==='clio'){renderClients();return}
  if(t.dataset.n){notes[t.dataset.n]=t.value;LS.set('notes',notes)}
});
document.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.it!=null&&(t.dataset.k==='q'||t.dataset.k==='p')){pf.itens[+t.dataset.it][t.dataset.k]=t.value;pf.warn=false;pf.warnPrice=false;pfTotal();return}
  if(t.dataset.pf&&t.tagName!=='SELECT'){pf[t.dataset.pf]=t.value;if(t.dataset.pf==='desc'||t.dataset.pf==='frete')pfTotal();return}
  if(t.closest&&t.closest('[data-form=acerto]')){acTot();return}
  if(t.id==='bq')renderBairros();
  if(t.id==='tpl'){tpl=t.value||DEFTPL;LS.set('tpl',tpl);cfgUpd=Date.now();LS.set('cfgupd',cfgUpd);queueSync()}
  if(t.id==='pq')pfind();
  if(t.id==='cq')cfind();
  if(t.id==='cliq')renderClients();
  if(t.id==='pedq')renderPedidos();
  if(t.id==='coord'){const c=parseCoord(t.value);if(c){setStart({...c,label:`coordenadas ${c.la.toFixed(4)}, ${c.lo.toFixed(4)}`});$('geomsg').classList.add('hide')}}
});
document.addEventListener('submit',e=>{const f=e.target;
  if(f.id==='cform'){e.preventDefault();submitForm();return}
  if(f.id==='pform'){e.preventDefault();savePedido();return}
  if(f.id==='acForm')return;
  const k=f.dataset.form;if(!k)return;e.preventDefault();
  if(['entrega','receber','acerto','nf'].includes(k)){submitPanel(f);return}
  const E=n=>f.elements[n],msg=$('mMsg');
  if(k==='entradaM'){const q=parseInt(E('q').value)||0;if(!E('prod').value||q<=0){msg.textContent='Escolha o produto e a quantidade.';return}
    const tipo=E('tipo').value;put('movs',{id:uid('m'),tipo,prod:E('prod').value,q:tipo==='perda'?-q:q,custo:r2(num(E('custo').value)),data:E('data').value||today(),ref:E('ref').value.trim()});
    if(tipo==='entrada'&&num(E('custo').value)>0){const x=prod(E('prod').value);put('produtos',{...x,custo:r2(num(E('custo').value))})}
    closeM();toast('Movimentação salva.');return}
  if(k==='contagem'){const S=stock();let n=0;for(const x of live('produtos')){const el=E('c_'+x.id);if(!el||el.value==='')continue;const c=parseInt(el.value)||0,d=c-S[x.id].fis;if(d){put('movs',{id:uid('m'),tipo:'ajuste',prod:x.id,q:d,contado:c,data:E('data').value||today(),ref:'Contagem'});n++}}
    closeM();toast(n?`${n} ${n===1?'ajuste salvo':'ajustes salvos'}.`:'Nada mudou: a contagem bateu com o sistema.');return}
  if(k==='xml'){saveXml();return}
  if(k==='prod'){const nome=E('nome').value.trim();if(!nome){msg.textContent='Escreva o nome do produto.';return}
    const id=E('id').value||uid('x'),old=prod(id)||{};
    put('produtos',{...old,id,nome,marca:E('marca').value.trim(),peso:E('peso').value.trim(),preco:r2(num(E('preco').value)),custo:r2(num(E('custo').value)),cx:Math.max(1,parseInt(E('cx').value)||1),min:Math.max(0,parseInt(E('min').value)||0),ean:E('ean').value.replace(/\D/g,''),sku:E('sku').value.trim(),ativo:E('ativo').checked});
    closeM();return}
});
$('acForm').addEventListener('submit',async e=>{e.preventDefault();if(!sb)return;$('acGo').disabled=true;$('acMsg').textContent='Entrando…';
  try{const {error}=await sb.auth.signInWithPassword({email:$('acEmail').value.trim(),password:$('acPass').value});
    if(error)$('acMsg').textContent=/invalid/i.test(error.message)?'E-mail ou senha não conferem.':'Não consegui entrar: '+error.message;else $('acPass').value=''}
  catch(err){$('acMsg').textContent='Não consegui entrar agora. Confira a internet e tente de novo.'}
  $('acGo').disabled=false});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueSync()});
addEventListener('online',queueSync);
addEventListener('hashchange',go);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('dlg').classList.contains('hide')){closeForm();return}if(!$('m').classList.contains('hide')){closeM();return}$('sheet').classList.add('hide')});
$('m').addEventListener('click',e=>{if(e.target===$('m')&&mState&&(mState.kind==='ped'||mState.kind==='movs'))closeM()});
const ro=new ResizeObserver(()=>{if(view==='rota'&&route&&!$('out').classList.contains('hide'))drawMap(route.ids.map(id=>byId[id]).filter(Boolean))});ro.observe($('map'));

/* =================================================================
   INÍCIO DO APP
   ================================================================= */
$('tpl').value=tpl;$('every').value=String(every);
go();sbInit();
(async()=>{
  try{
    const res=await fetch(window.YB_DATA||'data.json',{cache:'no-cache'});
    if(res.body&&res.body.getReader){const rd=res.body.getReader();let got=0,parts=[];
      for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;$('sub').textContent=`Carregando os lugares… ${Math.round(got/1024)} KB`}
      const buf=new Uint8Array(got);let off=0;for(const p of parts){buf.set(p,off);off+=p.length}
      D=JSON.parse(new TextDecoder().decode(buf))}
    else D=await res.json();
  }catch(err){$('sub').textContent='Não consegui carregar os lugares. Recarregue a página.';return}
  for(const r of D)byId[r.p]=r;
  st.bairros=st.bairros.filter(k=>D.some(r=>bkey(r)===k));
  $('sub').textContent=`${D.length.toLocaleString('pt-BR')} lugares da Grande Florianópolis: suplementos, naturais, academias, studios, salões, barbearias e quadras.`;
  if(!D.some(r=>r.l)){st.list=false;$('fList').closest('label').classList.add('hide')}
  renderCity();renderRotaAll();if(route)renderRoute(false);if($('cq').value)cfind();
})();
}
