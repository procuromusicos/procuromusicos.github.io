// Sessão por aparelho para as páginas públicas do Procuro Músicos.
;(()=>{
 'use strict'
 if(location.origin!=='https://procuromusicos.org'||window!==window.top||window.ContaPM)return
 const base='https://tesouro.agnos.com.br/escola/berklee-2026-09-26',privado=base+'/privado/'
 const prefixo='procuromusicos.org/identidade/v1/'
 const destino='/escola/transcri%C3%A7%C3%B5es/berklee_organ_final_2026_09_26/'
 const entrada=location.pathname==='/entrar/'||location.pathname==='/entrar/index.html'
 const fragmento=entrada?new URLSearchParams(location.hash.slice(1)):null
 const convite=fragmento?.get('convite'),codigo=fragmento?.get('codigo')
 if(entrada&&location.hash)history.replaceState(null,'',location.pathname)
 const temporario=(k,novo)=>{
  try{
   if(novo===null)sessionStorage.removeItem('pm:'+k)
   else if(novo!==undefined)sessionStorage.setItem('pm:'+k,novo)
   return sessionStorage.getItem('pm:'+k)
  }catch{return null}
 }
 if(convite&&/^[\w-]{43}$/.test(convite))temporario('convite',convite)
 let db=null,atual=null,aguardando=null,expira=0
 function abrir(){
  if(db)return db
  db=new Promise((resolve,reject)=>{
   if(!window.indexedDB||!crypto.subtle){reject(Error('O navegador não permite salvar uma sessão.'));return}
   const p=indexedDB.open('pm-conta',1)
   p.onupgradeneeded=()=>p.result.createObjectStore('aparelhos')
   p.onsuccess=()=>resolve(p.result)
   p.onerror=()=>reject(Error('Libere os dados deste site para manter o acesso.'))
  })
  return db
 }
 async function registro(v){
  const dados=await abrir()
  return new Promise((ok,erro)=>{
   const t=dados.transaction('aparelhos',v===undefined?'readonly':'readwrite')
   const itens=t.objectStore('aparelhos')
   const r=v===undefined?itens.get('principal'):v===null?itens.delete('principal'):itens.put(v,'principal')
   t.oncomplete=()=>ok(r.result);t.onabort=t.onerror=()=>erro(Error('O navegador bloqueou os dados da conta.'))
  })
 }
 const dec=valor=>{
  const x=new Uint8Array(valor)
  return btoa(String.fromCharCode(...x)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'')
 }
 async function chamada(rota,dados={},sessao=''){
  const arquivo=rota==='subir'
  const h={'Content-Type':arquivo?'application/octet-stream':'application/json'}
  if(sessao)h.Authorization='Bearer '+sessao
  if(arquivo)h['X-Nome']=encodeURIComponent(dados.name)
  const r=await fetch(privado+rota,{method:'POST',cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',headers:h,body:arquivo?dados:JSON.stringify(dados)})
  const v=await r.json().catch(()=>({}))
  if(!r.ok){const e=Error(v.erro||'Não foi possível concluir o acesso.');e.status=r.status;throw e}
  return v
 }
 function exibir(){
  for(const item of document.querySelectorAll('[data-caderno]'))item.hidden=!atual
  const btn=document.querySelector('[data-conta]')
  if(btn){btn.textContent=atual?atual.nome:'Entrar';btn.hidden=false}
  window.dispatchEvent(new CustomEvent('conta-pm',{detail:{nome:atual?.nome||''}}))
 }
 function atualizar(s){
  atual=s;expira=Date.now()+55*60*1000;exibir()
  return s
 }
 async function lembrar(){
  const disp=await registro()
  if(!disp)return null
  try{
   const {nonce}=await chamada('desafio',{id:disp.id})
   const payload=new TextEncoder().encode(prefixo+disp.id+'/'+nonce)
   const assinatura=dec(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},disp.privada,payload))
   return atualizar(await chamada('provar',{id:disp.id,nonce,assinatura}))
  }catch(e){
   if(e.status===401){await registro(null);return atualizar(null)}
   throw e
  }
 }
 async function renovar(){
  if(atual&&Date.now()<expira)return atual
  if(!aguardando)aguardando=lembrar().finally(()=>{aguardando=null})
  return aguardando
 }
 async function entrar(comprovante){
  const par=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify'])
  const publica=await crypto.subtle.exportKey('jwk',par.publicKey)
  // Teste escrita e leitura antes de gastar o convite.
  await registro()
  const confirmar=await abrir()
  await new Promise((ok,erro)=>{
   const t=confirmar.transaction('aparelhos','readwrite'),s=t.objectStore('aparelhos')
   s.put(par.privateKey,'teste');s.delete('teste');t.oncomplete=ok;t.onabort=t.onerror=erro
  })
  const sessao=await chamada('vincular',{codigo:comprovante,convite:temporario('convite')||'',publica})
  await registro({id:sessao.id,privada:par.privateKey})
  temporario('convite',null);temporario('anonimo',null)
  return atualizar(sessao)
 }
 async function requisitar(rota,dados={}){
  let s=await renovar()
  if(!s)throw Error('Entre para continuar.')
  try{return await chamada(rota,dados,s.chave)}
  catch(e){
   if(e.status!==401)throw e
   expira=0;s=await renovar()
   if(!s){if(atual)atualizar(null);throw Error('Seu acesso foi encerrado.')}
   return chamada(rota,dados,s.chave)
  }
 }
 function abrirLogin(){
  if(!entrada)temporario('volta',location.pathname+location.search+location.hash)
  location.assign('/entrar/')
 }
 const voltar=()=>{
  const url=temporario('volta');temporario('volta',null)
  const seguro=url&&url.startsWith('/')&&!url.startsWith('//')&&!url.includes('\\')&&new URL(url,location.origin).origin===location.origin
  location.replace(seguro?url:destino)
 }
 window.ContaPM={renovar,requisitar,abrirLogin,async revalidar(){
  expira=0
  try{const p=await renovar();if(!p&&atual)atualizar(null);return p}
  catch{atualizar(null);return null}
 },get perfil(){return atual}}
 async function acesso(){
  const menu=document.querySelector('header nav ul')
  if(menu&&!document.querySelector('[data-conta]')){
   const item=document.createElement('li'),a=document.createElement('a')
   a.setAttribute('data-conta','');a.href='/entrar/';a.textContent='Entrar'
   item.append(a);menu.append(item)
  }
  if(!entrada){
   const link=document.querySelector('[data-conta]')
   if(link)link.addEventListener('click',e=>{if(!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey){e.preventDefault();abrirLogin()}})
   try{await renovar()}catch{}
   if(!atual)exibir()
   return
  }
  const el=id=>document.getElementById(id),info=t=>{el('info').textContent=t}
  const logar=el('entrar'),sair=el('sair'),revogar=el('revogar')
  logar.onclick=()=>{try{window.opener=null}catch{}location.replace(base+'/entrar')}
  el('voltar').onclick=voltar
  sair.onclick=async()=>{
   try{await requisitar('sair');await registro(null);atualizar(null);temporario('anonimo',null);location.reload()}catch(e){info(e.message)}
  }
  revogar.onclick=()=>{el('confirmar').hidden=false;revogar.hidden=true}
  el('cancelar').onclick=()=>{el('confirmar').hidden=true;revogar.hidden=false}
  el('sim').onclick=async()=>{
   try{await requisitar('revogar',{confirmar:true});el('confirmar').hidden=true;info('O convite foi revogado e os aparelhos do Alex foram desconectados.')}catch(e){info(e.message)}
  }
  if(codigo){
   info('Confirmando o acesso…')
   try{await entrar(codigo);voltar();return}
   catch(e){info(e.message);logar.hidden=false;return}
  }
  if(temporario('convite')){
   el('titulo').textContent='Convite para a Escola'
   info('Use a conta que recebeu o convite. Depois deste primeiro acesso, o navegador lembra de você nas páginas do site.')
   logar.textContent='Aceitar convite e entrar';logar.hidden=false;return
  }
  try{
   const perfil=await renovar()
   if(!perfil){info('Use sua conta autorizada para colaborar com as transcrições.');logar.hidden=false;return}
   el('titulo').textContent='Olá, '+perfil.nome
   info('Este navegador vai manter seu acesso até você sair, apagar os dados do site ou ter o acesso revogado.')
   sair.hidden=false
   if(perfil.autor==='gustavo'){
    const situacao=await requisitar('situacao')
    revogar.hidden=!(situacao.aceito||situacao.pendente)
    el('situacao').textContent=situacao.aceito?'Alex já aceitou o convite.':situacao.pendente?'Convite do Alex pendente.':'Nenhum convite ativo.'
   }
  }catch(e){info(e.message);logar.hidden=false}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',acesso,{once:true})
 else acesso()
})()
