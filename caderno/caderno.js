'use strict'
;(()=>{
 const $=id=>document.getElementById(id),c=window.ContaPM
 const tipos={todos:['Todas as páginas','tudo'],referencia:['Referências','ref'],nota:['Notas','anot'],pauta:['Blog','art'],arquivo:['Arquivo','arq']}
 const singular={referencia:'Referência',nota:'Nota',pauta:'Pauta'}
 const etapas={ideia:'Ideias',pesquisa:'Pesquisa',redacao:'Redação',revisao:'Revisão',publicado:'Publicado'}
 const novoTexto={referencia:'Nova referência',nota:'Nova nota',pauta:'Nova pauta'}
 const normal=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/\s+/g,' ')
 const dataCurta=d=>new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short'}).format(d)
 const quando=d=>new Date(d).toLocaleString('pt-BR',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
 const el=(tipo,txt,classe)=>{
  const no=document.createElement(tipo)
  if(txt!=null)no.textContent=txt
  if(classe)no.className=classe
  return no
 }
 function botao(rotulo,acao,classe){
  const b=el('button',rotulo,classe);b.type='button';b.onclick=acao;return b
 }
 function icone(id){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use')
  svg.setAttribute('aria-hidden','true');use.setAttribute('href','#'+id);svg.append(use);return svg
 }
 const opcoes=(no,pares)=>no.replaceChildren(...pares.map(([valor,texto])=>new Option(texto,valor)))
 const texto=(id,msg='')=>{$(id).textContent=msg;$(id).hidden=!msg}
 const linkSeguro=s=>{try{const u=new URL(s);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u:null}catch{return null}}
 const janela=$('pagina'),form=$('edicao')
 let identidade=null,colecao='todos',filtro='',banco=[],resultados=[],pessoas=[],aberto=null,versaoAtual=0,citacoes=[],marcados=new Set()
 let leitura=0,edicao=0,ocupado=false,sujo=false,comecando=false,carregada=false,termo=''
 const nome=id=>pessoas.find(x=>x.id===id)?.nome||'Equipe'
 const porId=id=>banco.find(x=>x.id===id)
 const daColecao=(p,t)=>t==='arquivo'?p.arquivado:!p.arquivado&&(t==='todos'||p.tipo===t)
 const erro=msg=>{texto('erro',msg);if(msg)$('erro').scrollIntoView?.({block:'nearest'})}
 function informar(msg,ok=false){$('aviso').toggleAttribute('data-ok',ok);texto('aviso',msg)}
 function limpar(){
  leitura++;edicao++;identidade=null;carregada=false
  banco=[];resultados=[];pessoas=[];filtro='';colecao='todos';termo='';$('busca').value=''
  for(const id of ['lista','listaTags','tipos','aviso','total'])$(id).replaceChildren()
  fechar(true)
  $('acervo').hidden=true
 }
 function portaria(msg,tentar=false){
  limpar()
  $('portaria').hidden=false
  $('estadoLogin').textContent=msg
  $('login').hidden=tentar;$('tentar').hidden=!tentar
 }
 function problema(e){
  if(e.status===401||e.status===403){
   portaria('Esta sessão não tem acesso ao caderno. Entre com uma conta da equipe.');return
  }
  const msg=e.status&&e.status!==500?e.message:'Não foi possível acessar o caderno agora. Tente de novo.'
  if(janela.open){erro(msg);$('duplicar').hidden=e.status!==409}
  else if(!carregada)portaria(msg,true)
  else informar(msg)
 }
 async function entrar(){
  if(comecando)return
  if(!c){portaria('Abra o site do Procuro Músicos para entrar com a conta da equipe.');return}
  comecando=true
  try{
   const u=await c.renovar()
   if(!u){portaria('Guarde referências, conecte ideias e planeje os próximos textos do blog. Entre para abrir as páginas da equipe.');return}
   if(identidade&&identidade!==u.autor)limpar()
   identidade=u.autor
   await carregar(true)
   if(carregada&&/^#[0-9a-f-]{36}$/.test(location.hash))await abrir(location.hash.slice(1))
  }catch(e){problema(e)}
  finally{comecando=false}
 }
 const api=dados=>c.requisitar('caderno',dados)
 async function carregar(completo=false){
  if(!identidade)return
  const atual=++leitura,q=$('busca').value.trim()
  $('lista').setAttribute('aria-busy','true')
  try{
   if(completo||!carregada||!q){
    const r=await api({acao:'listar'})
    if(atual!==leitura)return
    banco=r.itens;pessoas=r.equipe
   }
   const dados=q?(await api({acao:'listar',busca:q})).itens:banco
   if(atual!==leitura)return
   resultados=dados;termo=q
   carregada=true;$('portaria').hidden=true;$('acervo').hidden=false;informar('')
   mostrar()
  }catch(e){if(atual===leitura)problema(e)}
  finally{if(atual===leitura)$('lista').removeAttribute('aria-busy')}
 }
 function escolher(t){colecao=t;filtro='';mostrar()}
 function filtrar(tag){
  if(colecao==='arquivo')colecao='todos'
  filtro=normal(tag)===normal(filtro)?'':tag
  mostrar()
 }
 function atualizarMenu(){
  $('tipos').replaceChildren(...Object.entries(tipos).map(([tipo,[titulo,simbolo]])=>{
   const b=botao(tipo==='todos'?'Tudo':titulo,()=>escolher(tipo));b.setAttribute('aria-pressed',String(colecao===tipo))
   b.prepend(icone(simbolo));b.append(el('small',resultados.filter(x=>daColecao(x,tipo)).length))
   return b
  }))
  const tags=new Map()
  for(const a of banco)if(!a.arquivado)for(const t of a.etiquetas){
   const k=normal(t),v=tags.get(k)||{tag:t,n:0};v.n++;tags.set(k,v)
  }
  $('tags').hidden=!tags.size
  $('listaTags').replaceChildren(...[...tags.values()].sort((a,b)=>b.n-a.n||a.tag.localeCompare(b.tag,'pt-BR')).map(({tag,n})=>{
   const b=botao('# '+tag,()=>filtrar(tag),'linhaTag')
   b.setAttribute('aria-pressed',String(normal(tag)===normal(filtro)));b.append(el('small',n));return b
  }))
 }
 function ficha(a,quadro=false){
  const li=el('article',null,'ficha'),h=el('h3'),meta=el('div',null,'meta')
  li.dataset.tipo=a.tipo;h.append(botao(a.titulo,()=>abrir(a.id)))
  if(quadro){
   li.append(h)
   if(a.responsavel)meta.append(el('span',nome(a.responsavel)))
   if(a.dia){const dia=el('time',dataCurta(new Date(a.dia+'T12:00:00')));dia.dateTime=a.dia;meta.append(dia)}
   if(a.vinculos.length)meta.append(el('span',a.vinculos.length===1?'1 vínculo':a.vinculos.length+' vínculos'))
   const etapa=el('select');etapa.setAttribute('aria-label','Etapa de '+a.titulo);opcoes(etapa,Object.entries(etapas));etapa.value=a.etapa
   etapa.onchange=async()=>{
    etapa.disabled=true;const para=etapa.value
    try{
     const {item}=await api({acao:'abrir',id:a.id})
     if(item.versao!==a.versao){await carregar(true);informar('Esta pauta foi editada. Confira a versão atual antes de mudar sua etapa.');return}
     await api({acao:'salvar',id:a.id,versao:a.versao,item:{...item,etapa:para}})
     await carregar(true)
    }catch(e){problema(e);etapa.value=a.etapa}
    finally{etapa.disabled=false}
   }
   if(meta.childElementCount)li.append(meta)
   li.append(etapa);return li
  }
  const tipo=el('span',singular[a.tipo],'tipoL');tipo.prepend(icone(tipos[a.tipo][1]))
  meta.append(tipo)
  if(a.etapa)meta.append(el('span',etapas[a.etapa]))
  const t=el('time',nome(a.editor)+' · '+dataCurta(a.alterado));t.dateTime=new Date(a.alterado).toISOString();t.title=quando(a.alterado)
  meta.append(t);li.append(meta,h)
  if(a.trecho)li.append(el('p',a.trecho,'resumo'))
  const info=el('div',null,'liens'),u=linkSeguro(a.url)
  if(u){
   const link=el('a',u.hostname.replace(/^www\./,'')+' ↗');link.href=u.href;link.target='_blank';link.rel='noopener noreferrer'
   info.append(link)
  }
  for(const tag of a.etiquetas)info.append(botao('#'+tag,()=>filtrar(tag),'etiqueta'))
  if(info.childElementCount)li.append(info)
  return li
 }
 function mostrar(){
  atualizarMenu()
  const itens=resultados.filter(p=>daColecao(p,colecao)&&(!filtro||p.etiquetas.some(t=>normal(t)===normal(filtro))))
  const lista=$('lista'),board=colecao==='pauta'
  $('nomeLista').textContent=board?'Planejamento do blog':tipos[colecao][0]
  $('total').textContent=itens.length
  texto('limparFiltro',filtro?'#'+filtro+'   ×':'')
  lista.replaceChildren();lista.classList.toggle('quadro',board)
  if(board){
   for(const [k,t] of Object.entries(etapas)){
    const coluna=el('section',null,'coluna'),h=el('h3',t)
    const pautas=itens.filter(x=>x.etapa===k).sort((a,b)=>(a.dia||'z').localeCompare(b.dia||'z'))
    h.append(el('small',pautas.length));coluna.append(h,...pautas.map(a=>ficha(a,true)),botao('+ Nova pauta',()=>nova('pauta',{etapa:k}),'simples'))
    lista.append(coluna)
   }
  }else if(itens.length)lista.append(...itens.map(a=>ficha(a)))
  else{
   const vazio=el('div',null,'vazio'),buscando=!!(filtro||termo),arquivo=colecao==='arquivo'
   const tipo=colecao==='nota'?'nota':'referencia'
   vazio.append(icone(buscando?'lupa':tipos[tipo][1]),
    el('h3',buscando?'Nada encontrado':arquivo?'O arquivo está vazio':tipo==='nota'?'Registre uma ideia':'Qual é a primeira referência?'),
    el('p',buscando?'Tente uma palavra diferente ou remova os filtros.':arquivo?'As páginas arquivadas podem ser recuperadas aqui.':tipo==='nota'?'Guarde um esboço ou uma pergunta e conecte suas fontes.':'Cole um link, anote o que chamou sua atenção e relacione a fonte a uma pauta.'))
   if(buscando)vazio.append(botao('Limpar filtros',limparBusca))
   else if(!arquivo)vazio.append(botao('+ '+novoTexto[tipo],()=>nova(tipo)))
   lista.append(vazio)
  }
 }
 function limparBusca(){filtro='';$('busca').value='';carregar(true)}
 function descartar(){return !sujo||window.confirm('Descartar as alterações que ainda não foram salvas?')}
 function reset(){
  sujo=false;aberto=null;versaoAtual=0;citacoes=[];marcados.clear();form.reset()
  for(const id of ['opcoes','ligacoes','versao','responsavel','credito','erro','tituloDialogo'])$(id).replaceChildren()
  $('abrirFonte').removeAttribute('href')
 }
 function fechar(forcar=false){
  if(!forcar&&(ocupado||!descartar()))return
  edicao++;if(janela.open)janela.close()
  reset()
  if(location.hash)history.replaceState(null,'',location.pathname+location.search)
 }
 function doTipo(){
  const pauta=$('tipo').value==='pauta'
  $('editorial').hidden=!pauta
  $('gerarPauta').hidden=pauta||!aberto?.id||aberto.arquivado||aberto.versao!==versaoAtual
  if(!aberto?.id)$('tituloDialogo').textContent=novoTexto[$('tipo').value]
 }
 function fonte(){
  const u=linkSeguro($('url').value)
  $('abrirFonte').hidden=!u
  if(u)$('abrirFonte').href=u.href;else $('abrirFonte').removeAttribute('href')
 }
 function contar(){$('contagemVinculos').textContent=marcados.size?'Páginas vinculadas ('+marcados.size+')':'Vincular páginas'}
 function opcoesVinculo(){
  const q=normal($('procurar').value)
  const op=banco.filter(x=>x.id!==aberto?.id&&(!x.arquivado||marcados.has(x.id))&&normal(x.titulo).includes(q))
  $('opcoes').replaceChildren(...op.map(x=>{
   const label=el('label',x.titulo,'vinculo'),input=el('input')
   input.type='checkbox';input.checked=marcados.has(x.id)
   input.onchange=()=>{if(input.checked)marcados.add(x.id);else marcados.delete(x.id);contar();ligacoes();sujo=true}
   label.prepend(input);return label
  }))
  if(!op.length)$('opcoes').append(el('p','Nenhuma outra página encontrada.'))
  contar()
 }
 function ligacoes(){
  const box=$('ligacoes');box.replaceChildren()
  for(const [rotulo,ids] of [['Links para',marcados],['Citada em',citacoes]]){
   const a=[...ids].map(porId).filter(Boolean)
   if(!a.length)continue
   const grupo=el('div');grupo.append(el('b',rotulo),...a.map(x=>botao(x.titulo,()=>abrir(x.id))))
   box.append(grupo)
  }
 }
 function preencher({item,versoes=[],atual=0,citacoes:refs=[]}){
  reset()
  aberto=item;versaoAtual=atual;citacoes=refs;marcados=new Set(item.vinculos||[])
  const antiga=!!item.id&&item.versao!==atual
  $('tituloDialogo').textContent=antiga?'Revisão '+item.versao:singular[item.tipo]
  $('revisoes').hidden=!item.id;opcoes($('versao'),versoes.map(v=>[v.versao,'v'+v.versao+' · '+nome(v.editor)+' · '+quando(v.data)]))
  $('versao').value=String(item.versao)
  opcoes($('responsavel'),[['','A definir'],...pessoas.map(m=>[m.id,m.nome])])
  opcoes($('etapa'),Object.entries(etapas))
  for(const k of ['tipo','titulo','url','corpo','dia','responsavel','etapa'])$(k).value=item[k]||(k==='etapa'?'ideia':'')
  $('etiquetas').value=(item.etiquetas||[]).join(', ')
  $('campos').disabled=$('tipo').disabled=antiga
  $('arquivar').hidden=antiga||!item.id;$('arquivar').textContent=item.arquivado?'Desarquivar':'Arquivar'
  $('salvar').textContent=antiga?'Restaurar revisão':'Salvar'
  $('duplicar').hidden=true;$('relacoes').open=false;$('procurar').value=''
  $('credito').textContent=item.id?'Criada por '+nome(item.autor)+' · Última edição de '+nome(item.editor)+' em '+quando(item.alterado):''
  fonte();doTipo();opcoesVinculo();ligacoes();erro('')
  if(!janela.open)janela.showModal()
  janela.querySelector('.miolo').scrollTop=0
  if(item.id)history.replaceState(null,'','#'+item.id)
  else{history.replaceState(null,'',location.pathname+location.search);$('titulo').focus()}
 }
 function nova(tipo,base={}){
  if(ocupado||!descartar())return
  edicao++;preencher({item:{tipo,etiquetas:filtro?[filtro]:[],...base}})
 }
 async function abrir(id,revisao){
  if(ocupado||!descartar()){if(aberto)$('versao').value=String(aberto.versao);return}
  const n=++edicao
  try{const dados=await api({acao:'abrir',id,revisao});if(n===edicao&&identidade)preencher(dados)}
  catch(e){if(n===edicao)problema(e)}
 }
 function dados(){
  const item={}
  for(const k of ['titulo','tipo','url','corpo','etapa','responsavel','dia'])item[k]=$(k).value.trim()
  item.etiquetas=$('etiquetas').value.split(',').map(s=>s.trim().replace(/^#+/,'')).filter(Boolean)
  const vs=new Set(marcados)
  for(const [,nome] of item.corpo.matchAll(/\[\[([^\[\]\n]{1,165})\]\]/g)){
   const candidatos=banco.filter(x=>x.id!==aberto?.id&&!x.arquivado&&normal(x.titulo)===normal(nome))
   if(candidatos.length===1)vs.add(candidatos[0].id)
   else if(candidatos.length>1&&!candidatos.some(a=>vs.has(a.id)))throw Error('Há títulos repetidos. Escolha a página na lista de vínculos.')
  }
  item.vinculos=[...vs];return item
 }
 async function gravar(acao='salvar',copia=false){
  if(ocupado||!aberto)return
  let item
  try{item=dados()}catch(e){erro(e.message);return}
  if(acao==='arquivar'&&!descartar())return
  const pedido={acao}
  if(!copia&&aberto.id)Object.assign(pedido,{id:aberto.id,versao:versaoAtual})
  if(acao==='salvar')pedido.item=copia?{...item,titulo:item.titulo.slice(0,157)+' (cópia)'}:item
  if(acao==='arquivar')pedido.arquivado=!aberto.arquivado
  if(acao==='restaurar')pedido.revisao=aberto.versao
  ocupado=true;erro('');const n=++edicao
  form.inert=true
  try{
   const {item:p}=await api(pedido)
   if(n!==edicao||!identidade)return
   fechar(true)
   if(acao==='arquivar')colecao=p.arquivado?'arquivo':'todos'
   else if(copia||colecao!=='todos'&&colecao!==p.tipo)colecao=p.arquivado?'arquivo':p.tipo
   filtro='';$('busca').value=''
   await carregar(true)
  }catch(e){if(n===edicao)problema(e)}
  finally{ocupado=false;form.inert=false}
 }
 function baixar(){
  if(!aberto)return
  const p=Object.fromEntries(['titulo','corpo','url','tipo','responsavel','dia','etiquetas','etapa'].map(k=>[k,$(k).value.trim()]))
  const titulo=p.titulo||'Sem título'
  const linhas=['# '+titulo]
  if(p.url)linhas.push(p.url)
  if(p.tipo==='pauta')linhas.push([etapas[p.etapa],p.responsavel&&nome(p.responsavel),p.dia].filter(Boolean).join(' · '))
  if(p.etiquetas)linhas.push(p.etiquetas.split(',').map(t=>'#'+t.trim().replace(/\s+/g,'-')).join(' '))
  if(p.corpo)linhas.push(p.corpo)
  if(marcados.size)linhas.push('## Páginas vinculadas\n\n'+[...marcados].map(porId).filter(Boolean).map(x=>'- [['+x.titulo+']]').join('\n'))
  const a=el('a')
  a.href=URL.createObjectURL(new Blob([linhas.join('\n\n')+'\n'],{type:'text/markdown;charset=utf-8'}))
  a.download=(normal(titulo).replace(/[^a-z0-9]+/g,'-').slice(0,72)||'caderno')+'.md';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 $('login').onclick=()=>c?c.abrirLogin():location.assign('https://procuromusicos.org/caderno/')
 $('tentar').onclick=entrar
 $('novo').onclick=()=>nova(singular[colecao]?colecao:'referencia')
 $('atualizar').onclick=()=>carregar(true)
 $('busca').oninput=()=>carregar()
 $('limparFiltro').onclick=()=>filtrar(filtro)
 $('fechar').onclick=()=>fechar()
 janela.oncancel=e=>{e.preventDefault();fechar()}
 $('versao').onchange=()=>abrir(aberto.id,Number($('versao').value))
 $('tipo').onchange=doTipo;$('url').oninput=fonte;$('procurar').oninput=opcoesVinculo
 $('arquivar').onclick=()=>gravar('arquivar')
 $('duplicar').onclick=()=>gravar('salvar',true)
 $('gerarPauta').onclick=()=>nova('pauta',{titulo:aberto.titulo,etiquetas:aberto.etiquetas,vinculos:[aberto.id]})
 $('baixar').onclick=baixar
 form.oninput=e=>{if(!['versao','procurar'].includes(e.target.id))sujo=true}
 form.onsubmit=e=>{e.preventDefault();gravar(aberto.id&&aberto.versao!==versaoAtual?'restaurar':'salvar')}
 window.addEventListener('beforeunload',e=>{if(sujo){e.preventDefault();e.returnValue=true}})
 window.addEventListener('conta-pm',()=>{
  if(!c?.perfil)portaria('Entre com a conta da equipe para acessar o caderno.')
  else if(identidade!==c.perfil.autor)entrar()
 })
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&identidade&&!ocupado)carregar(true)})
 window.addEventListener('pagehide',e=>{if(e.persisted)$('acervo').hidden=true})
 window.addEventListener('pageshow',e=>{if(e.persisted)entrar()})
 entrar()
})()
