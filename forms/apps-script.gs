/**
 * procuromusicos.org: recebe o formulário do site, grava na planilha e avisa por e-mail.
 *
 * Como instalar (uma vez, ~2 min, logado como agnos.techs@gmail.com):
 * 1. Abra https://script.google.com e crie um projeto novo (ou Extensões > Apps Script na planilha).
 * 2. Apague o que tiver e cole este arquivo inteiro. Salve.
 * 3. Implantar > Nova implantação > tipo "App da Web".
 *    Executar como: Eu. Quem pode acessar: Qualquer pessoa. Implantar.
 * 4. Autorize (o Google vai avisar que o app não é verificado: Avançado > Acessar).
 * 5. Copie a URL que termina em /exec e cole em FORM_URL no index.html do site
 *    e em api_conversa no _config.yml do blog (curtidas, compartilhamentos e comentários).
 */

const AVISAR = 'agnos.techs@gmail.com';
const PLANILHA_ID = '1Laj2WIuGrVZXbg8qMU80cNOS0WUJ0DzlIuuougRegbM'; // procuromusicos - cadastros
const CAMPOS = ['quando', 'tipo', 'nome', 'cidade', 'contato', 'instrumentos', 'estilos',
  'formacao', 'link', 'evento', 'data', 'orcamento', 'mensagem', 'exp', 'local']; // exp = variantes de teste A/B que a pessoa viu (EXPERIMENTOS.md)

// ---------- Blog: curtidas, compartilhamentos, comentários e respostas ----------
// Abas criadas sozinhas na mesma planilha: "blog-comentarios" e "blog-contadores".
// Para esconder um comentário, mude a coluna "visivel" para NAO.
const ABA_COM = 'blog-comentarios', ABA_CONT = 'blog-contadores';

function aba(nome, cab) {
  const pl = SpreadsheetApp.openById(PLANILHA_ID);
  let a = pl.getSheetByName(nome);
  if (!a) { a = pl.insertSheet(nome); a.appendRow(cab); }
  return a;
}
function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function postValido(s) { return /^[a-z0-9-]{1,120}$/.test(String(s || '')); }

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.acao === 'contagem') return contagem();
  if (p.acao !== 'ler' || !postValido(p.post)) return json({ ok: false });
  const cont = aba(ABA_CONT, ['post', 'curtidas', 'compart']).getDataRange().getValues()
    .find(function (r) { return r[0] === p.post; }) || [p.post, 0, 0];
  const coments = aba(ABA_COM, ['quando', 'post', 'id', 'pai', 'nome', 'texto', 'visivel']).getDataRange().getValues()
    .slice(1)
    .filter(function (r) { return r[1] === p.post && String(r[6]).toUpperCase() !== 'NAO'; })
    .map(function (r) { return { quando: r[0], id: String(r[2]), pai: String(r[3] || ''), nome: String(r[4]), texto: String(r[5]) }; });
  return json({ ok: true, curtidas: Number(cont[1]) || 0, compart: Number(cont[2]) || 0, coments: coments });
}

// Contador da lista de espera no site: só números (total e por tipo), nunca nomes ou contatos.
function contagem() {
  const linhas = SpreadsheetApp.openById(PLANILHA_ID).getSheets()[0].getDataRange().getValues().slice(1)
    .filter(function (r) { return r[2] || r[4]; });
  const musicos = linhas.filter(function (r) { return r[1] === 'musico'; }).length;
  return json({ ok: true, total: linhas.length, musicos: musicos, contratantes: linhas.length - musicos });
}

function blog(p) {
  if (!postValido(p.post)) return json({ ok: false });
  if (p.acao === 'comentar') {
    if (p.site_url) return json({ ok: true });
    const nome = limpar(p.nome).slice(0, 60), texto = limpar(p.texto).slice(0, 1500);
    if (!nome || !texto) return json({ ok: false });
    const id = Utilities.getUuid().slice(0, 8);
    aba(ABA_COM, ['quando', 'post', 'id', 'pai', 'nome', 'texto', 'visivel'])
      .appendRow([new Date(), p.post, id, limpar(p.pai).slice(0, 20), nome, texto, 'SIM']);
    MailApp.sendEmail(AVISAR, 'procuromusicos blog: comentário em ' + p.post,
      nome + (p.pai ? ' (resposta)' : '') + ':\n\n' + texto +
      '\n\nhttps://procuromusicos.github.io/blog/ · para esconder, marque NAO na aba ' + ABA_COM);
    return json({ ok: true, id: id });
  }
  const col = { curtir: [1, 1], descurtir: [1, -1], compartilhar: [2, 1] }[p.acao];
  if (!col) return json({ ok: false });
  const a = aba(ABA_CONT, ['post', 'curtidas', 'compart']);
  const vals = a.getDataRange().getValues();
  let i = vals.findIndex(function (r) { return r[0] === p.post; });
  if (i < 0) { a.appendRow([p.post, 0, 0]); i = vals.length; }
  const cel = a.getRange(i + 1, col[0] + 1);
  cel.setValue(Math.max(0, (Number(cel.getValue()) || 0) + col[1]));
  return json({ ok: true });
}

// ---------- Onde tem? Cidade aproximada de quem procura (site, seção "onde tem?") ----------
// fonte: ip (estimada pela conexão), gps (a pessoa compartilhou) ou escolha (trocou a cidade no título).
// Grava só cidade e um ponto arredondado (2 casas, uns 1 km). Aba "locais" criada sozinha.
function local(p) {
  aba('locais', ['quando', 'fonte', 'cidade', 'lat', 'lon', 'exp'])
    .appendRow([new Date(), limpar(p.fonte).slice(0, 10), limpar(p.cidade).slice(0, 80),
      Number(p.lat) || '', Number(p.lon) || '', limpar(p.exp).slice(0, 200)]);
  return resposta();
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    const p = (e && e.parameter) || {};
    if (p.acao === 'local') return local(p);
    if (p.acao) return blog(p);
    if (p.site_url) return resposta(); // campo-armadilha contra robô: humano não preenche

    const planilha = SpreadsheetApp.openById(PLANILHA_ID);
    const aba = planilha.getSheets()[0];
    const linha = CAMPOS.map(function (c) {
      return c === 'quando' ? new Date() : limpar(p[c]);
    });
    aba.appendRow(linha);

    const resumo = CAMPOS
      .filter(function (c) { return c !== 'quando' && p[c]; })
      .map(function (c) { return c + ': ' + limpar(p[c]); })
      .join('\n');
    MailApp.sendEmail(AVISAR,
      'procuromusicos: novo cadastro (' + (limpar(p.tipo) || '?') + ')',
      resumo + '\n\nPlanilha: ' + planilha.getUrl());
    return resposta();
  } finally {
    lock.releaseLock();
  }
}

// Evita fórmula injetada na planilha (texto começando com = + - @) e corta textos enormes.
function limpar(v) {
  var s = String(v || '').slice(0, 1000).trim();
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function resposta() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
