# Experimentos de UX (testes A/B)

Cada mudança de UX que é **escolha de gosto, e não certeza**, entra aqui como experimento. Assim dá para:

- ver a árvore de decisões (o que era, o que virou, por quê);
- voltar a uma versão antiga ou combinar com coisa nova;
- um dia ligar o teste meio a meio e medir qual converte mais.

## De onde vem a ideia: *A startup enxuta* (Eric Ries, 2011)

Ries conta o caso da **IMVU**, a startup de avatares 3D que ele cofundou em 2004. Lá, quase toda mudança no produto ia ao ar como **teste dividido** (*split test*): metade dos visitantes via a versão nova e metade a antiga. A decisão saía do número, não da opinião de quem desenhou. O que o livro ensina, aplicado aqui:

- **Construir → medir → aprender.** Cada variante é uma hipótese ("'Quero contratar' faz mais gente se cadastrar do que 'Procuro música'"). Ela só vale depois de medida.
- **Métricas acionáveis, não de vaidade.** Visita e clique bonito não decidem nada. A métrica que decide é a **conversão**: cadastro enviado, por variante.
- **Os três As da métrica:**
  - acionável (diz o que fazer);
  - acessível (todo mundo entende);
  - auditável (dá para conferir linha por linha na planilha).
- **Coorte.** Comparar quem chegou no mesmo período vendo A contra quem viu B, e não "antes" contra "depois". O antes/depois mistura o efeito do botão com época, divulgação e feriado.
- **Pivotar ou perseverar.** Com o resultado na mão, fica a vencedora, a perdedora vira galho morto (registrado aqui) e a próxima hipótese nasce dela.

## Como está montado no site

- **Textos de cada variante:** no objeto `EXPERIMENTOS`, no fim do `index.html`. Cada elemento do teste tem `data-exp="<id>"` e `data-exp-i="<posição>"`.
- **`ativa`:** a variante que todo mundo vê hoje. O HTML já vem escrito com ela, para não piscar.
- **`divisao`:**
  - `null` significa que não há teste rodando.
  - Para testar, coloque `{A:50,B:50}`. Cada visitante sorteia uma variante na primeira visita e fica nela (`localStorage`, chave `exp:<id>`).
- **Prévia de uma variante:** `https://procuromusicos.org/?exp=home-cta:A`.
- **Medição:**
  - A variante vista vai no campo escondido `exp` do cadastro (ex.: `home-cta=B`).
  - O Apps Script grava `exp` como última coluna da planilha "procuromusicos - cadastros".
  - Conversão por variante = cadastros com `home-cta=A` contra cadastros com `home-cta=B`, no mesmo período.
- **Ainda falta (para o teste valer):** contar **visitantes** por variante, que é o denominador.
  - Só com cadastros dá para comparar volume em período igual com 50/50, mas não a taxa.
  - Opções: um contador sem rastreador pessoal (Plausible/GoatCounter com evento por variante) ou uma rota `acao=visita` no Apps Script.
  - O README promete "sem rastreador": escolher algo que respeite isso.

## Regras do git (para a árvore ficar legível)

1. **Um commit por variante**, só com a mudança daquele experimento (nada de misturar caneca, texto e botão no mesmo commit).
2. **Mensagem** começa com `exp(<id>): <variante> ...`, ex.: `exp(home-cta): B "Quero tocar / Quero contratar"`.
3. **Tags anotadas** marcam cada ponto da árvore: `exp/<id>/<variante>`.
   - Ex.: `exp/home-cta/A` = último commit em que a home tinha "Sou músico / Procuro música".
   - Ver a árvore: `git log --oneline --decorate --tags='exp/*'`.
   - Abrir uma versão antiga: `git checkout exp/home-cta/A`.
4. **Variante antiga continua viva** no objeto `EXPERIMENTOS`. Voltar ou testar contra ela é trocar `ativa` ou `divisao`, sem reverter commit.
5. **Ao encerrar um teste**, registrar o resultado na tabela abaixo (período, cadastros por variante, decisão) e marcar a vencedora com a tag `exp/<id>/vencedora`.

## Mapa dos experimentos

| id | variante | o que muda | desde | commit / tag | estado |
|---|---|---|---|---|---|
| home-cta | A | botões da home: **Sou músico** / **Procuro música** | 01/12/2026 | `exp/home-cta/A` | guardada, pronta para teste |
| home-cta | B | botões da home: **Quero tocar** / **Quero contratar** (escolha do Gustavo, 13/12/2026) | 13/12/2026 | `exp/home-cta/B` | guardada |
| home-cta | C | botões da home: **Quero tocar** / **Procuro contratar** (Gustavo trocou o "Quero" do contratante, 14/12/2026) | 14/12/2026 | `exp/home-cta/C` | guardada (durou minutos; corrigida para D) |
| home-cta | D | botões da home: **Quero tocar** / **Preciso contratar** (correção do Gustavo, 14/12/2026) | 14/12/2026 | `exp/home-cta/D` | guardada |
| home-cta | E | botões da home: **Quero tocar!** / **Preciso contratar!!** (mesmos verbos de D, com exclamação; Gustavo, 19/12/2026) | 19/12/2026 | `exp/home-cta/E` | **ativa (100%)** |
| home-lead | A | subtítulo da home: "A gente junta os músicos e contratantes **daqui** pra **tocar mais** e se apoiar. Você **está procurando levar** música ao vivo?" | 01/12/2026 | `exp/home-lead/A` | guardada |
| home-lead | B | subtítulo: "A gente junta os músicos e contratantes **aqui** pra **juntos fazer mais** e se apoiar. Você **também quer mais** música ao vivo?" (Gustavo, 14/12/2026) | 14/12/2026 | `exp/home-lead/B` | guardada |
| home-lead | C | subtítulo: troca só a primeira frase por "A gente junta os músicos e **os** contratantes pra **fazer mais som** e se apoiar."; continua "Você também quer mais música ao vivo? Tem gente certa pra ajudar por aqui!" (Gustavo, 19/12/2026) | 19/12/2026 | `exp/home-lead/C` | **ativa (100%)** |
| home-onde | A | selo "♪ Cooperativa de músicos · Ourinhos, São Carlos e região", seta "veja mais" para a seção do músico, sem mapa | 01/12/2026 | `exp/home-onde/A` | guardada |
| home-onde | B | selo só "♪ Cooperativa de músicos"; seta "onde tem?"; seção nova logo depois do hero: tela de computador "consultando" + mapa com os lugares e o valor de referência, na cidade estimada da pessoa (trocável no título), pedindo para compartilhar a localização (Gustavo, 14/12/2026) | 14/12/2026 | `exp/home-onde/B` | **ativa (100%)** |
| banda-cor | A | faixa da citação do Wooten em preto e branco | 01/12/2026 | `exp/banda-cor/A` | guardada |
| banda-cor | B | a faixa ganha tom roxo-rosa ao chegar na tela ou com o mouse em cima, e a palavra *groove* acende em rosa (Gustavo, 19/12/2026) | 19/12/2026 | `exp/banda-cor/B` | **ativa (100%)** |
| cadastro | A | formulário em cartão branco no fundo da página, abas em pílula "Sou músico ou banda / Procuro música ou professor", título "Conta pra gente quem você é" | 01/12/2026 | `exp/cadastro/A` | guardada (o HTML mudou um pouco: campos opcionais agora ficam em "Contar mais") |
| cadastro | B | "Entre na lista de espera": fundo igual ao da capa, seção do tamanho da tela (cabe em 100vh no notebook), cartão em destaque com cantos redondos, abas de verdade "Quero tocar / Preciso contratar", campos opcionais escondidos em "Contar mais", botão Enviar com avião de papel que voa ao enviar e vira um ✓, contador real da lista (lido da planilha; escondido enquanto o Apps Script não estiver implantado) (Gustavo, 19/12/2026) | 19/12/2026 | `exp/cadastro/B` | **ativa (100%)** |
| onde-vagas | A | sem calendário: o mapa mostra só lugar e valor por hora | 14/12/2026 | `exp/onde-vagas/A` | guardada |
| onde-vagas | B | logo depois do mapa, calendário de **dias vagos** estilo GitHub (13 semanas; mais verde = mais lugares com a data aberta), filtro por lugar, toque no dia mostra os lugares e os botões "Me oferecer pra tocar" e "Sou do lugar: abrir esta data" (preenchem o cadastro). Datas **simuladas** e avisadas até os lugares marcarem a agenda (Gustavo, 19/12/2026) | 19/12/2026 | `exp/onde-vagas/B` | **ativa (100%)** |

### Hipóteses por experimento

- **home-cta.** Verbo de vontade ("quero") puxa mais ação do que identidade ("sou", "procuro"). "Contratar" deixa claro para o contratante o que ele faz aqui. E testa só a energia (exclamação) sobre D. C e D testam outros verbos só do lado de quem contrata: "procuro" (busca) e "preciso" (necessidade) contra "quero" (vontade). Hoje o hover segue igual nas duas: tocar deixa a foto esverdeada, contratar mostra a cor original.

- **home-lead.** C: primeira frase mais concreta ("fazer mais som"). "Juntos fazer mais" fala da cooperativa inteira (músico e contratante), não só de tocar; "também quer mais música ao vivo?" convida quem já gosta, em vez de supor que a pessoa está procurando.

- **home-onde.** Mostrar logo de cara que existe música perto da pessoa (e quanto custa) puxa mais cadastro de contratante do que dizer as cidades no selo. De quebra mede de onde vêm as buscas.
  - Cidade: estimada pela conexão (get.geojs.io, sem chave); botão para compartilhar a localização exata aparece sempre que a pessoa ainda não compartilhou; o nome da cidade no título é um seletor.
  - Dados: `dados/espacos.json`, gerado de `mapa-artistas-espacos.csv` por `dados/geocodificar.py` (Nominatim). Espaço sem endereço fica espalhado perto do centro da cidade, marcado "posição aproximada".
  - Visual (v2, 14/12): mapa vetorial MapLibre + OpenFreeMap recolorido em preto e branco como fundo da seção inteira, notebook em CSS 3D que abre a tampa, voo inclinado até a cidade e pinos com etiqueta. Escolhido entre duas propostas (Codex e Claude), em `../propostas/`.
  - Valor no mapa: referência da cooperativa (R$ 100–200/h por músico), não o que cada lugar paga.
  - Medição: campo `local` no cadastro e rota `acao=local` do Apps Script (aba "locais": quando, fonte ip/gps/escolha, cidade, lat/lon com 2 casas, variantes vistas).

### Candidatos (próximos galhos, ainda não feitos)

- As abas do cadastro ("Sou músico ou banda" / "Procuro música ou professor") alinhadas ao texto da variante ativa.
- O título do hero (o subtítulo já virou o experimento home-lead).
- A ordem das seções (contratante primeiro contra músico primeiro).

- **banda-cor.** Uma cor que só aparece ali (roxo-rosa, num site todo preto e branco) segura o olho na citação e faz a pessoa parar para ler.

- **cadastro.** Um formulário que parece curto (5 campos à vista, o resto opcional) e que ocupa a tela inteira, com o mesmo clima da capa, converte mais do que um cartão comprido no fim da página. "Lista de espera" com número real de pessoas dá prova social sem inventar nada.

- **onde-vagas.** Ver *quando* tem palco livre é mais acionável do que o preço: o músico se oferece para um dia concreto e o dono do lugar abre uma data. Mede-se pelos cadastros cuja mensagem vem do calendário.

## Resultados

Nenhum teste rodado ainda.
