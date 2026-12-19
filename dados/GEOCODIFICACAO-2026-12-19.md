# Geocodificação de espacos.json, 19/12/2026

## Causa do erro em São Carlos

`geocodificar.py` só aproveita endereço da coluna `contato_publico` do CSV. Em São Carlos o endereço estava na coluna `onde_toca_ou_quem_tocou`, então 11 das 14 casas caíram no fallback "cidade". O primeiro resultado do Nominatim para "São Carlos, SP" é o centroide do município (-21.8788, -47.85676), que fica na zona rural, uns 15 km ao norte da cidade. O centro urbano é o segundo resultado (-22.01803, -47.89115, perto da Praça XV/Catedral). Benedito estava no Largo São Benedito, porque a busca casou só o nome.

Fontes usadas: as páginas de casa do TocaOnde (endereço e lat/lon do Google), OSM (Nominatim reverse, POIs e prédios com número), Restaurant Guru, WCB News e benditoguia. Onde o OSM não tem o número da casa, o ponto é o do TocaOnde, conferido no Nominatim reverse para cair na rua certa e na altura certa da numeração (ex.: Conde do Pinhal 2952 fica a 45 m do ponto do Liberty).

## São Carlos (antes → depois)

| Casa | Antes | Depois | Precisão | Endereço e fonte |
|---|---|---|---|---|
| Liberty Music Hall | -21.8788, -47.85676 | -22.01755, -47.88167 | endereço | R. Conde do Pinhal, 2919. Fontes: TocaOnde e Sympla; ponto interpolado pelos números do OSM (2553 e 2952) |
| Bombar | -21.8788, -47.85676 | -22.00454, -47.89123 | endereço | Av. Trabalhador São-Carlense, 1140. Fontes: TocaOnde, Restaurant Guru e São Carlos no Toque |
| Komb's Bar | -22.02661, -47.8746 | -22.02658, -47.87456 | nome | Já estava certo (POI "Komb's bar espetinhos" no OSM). Endereço: Av. Com. Alfredo Maffei, 4320 (aCidadeON) |
| Lua Cheia Bar | -21.8788, -47.85676 | -22.01697, -47.8859 | endereço | R. Major José Inácio, 2518. Fontes: TocaOnde e Restaurant Guru |
| Carmélia Bar e Petiscaria | -21.8788, -47.85676 | -21.98632, -47.92536 | endereço | Av. Romualdo Villani, **850**, Jd. Ipanema. Fontes: TocaOnde e WCB News. O CSV dizia 950 |
| The George's Pub | -21.8788, -47.85676 | -22.01581, -47.88837 | endereço | R. Sete de Setembro, 2263. Fonte: TocaOnde; o prédio com esse número existe no OSM |
| Benedito | -22.02211, -47.89306 | -22.01803, -47.89115 | cidade | **Fechado definitivamente**, segundo o Restaurant Guru (fonte única). Último endereço: R. Episcopal, 1423 |
| Backstage São Carlos | -21.8788, -47.85676 | -22.01803, -47.89115 | cidade | Sem endereço confirmado. O Restaurant Guru marca um "Backstage Pub" **fechado** na R. Treze de Maio, 2034; não confirmei que é o @backstagepubsc |
| Gabrielle Cultural Lounge | -21.8788, -47.85676 | -22.00911, -47.85364 | endereço | R. Victório Bonucci, 920, Jd. Tangará. Fontes: ponto do benditoguia, reverse na rua certa e Restaurant Guru. Funcionamento incerto |
| Sesc São Carlos | -22.01693, -47.90561 | -22.01692, -47.9056 | nome | Já estava certo (POI do OSM). Endereço: Av. Com. Alfredo Maffei, 700 |
| Casa do Blues / Jardim do Éden | -21.8788, -47.85676 | -22.01594, -47.89634 | endereço | R. Sete de Setembro, 1447. Fonte: TocaOnde; o reverse dá o nº 1478, do outro lado da rua |
| Casa Catarino | -21.8788, -47.85676 | -22.02338, -47.89474 | endereço | Praça Antônio Prado, 36. Fonte: TocaOnde. O ponto fica na esquina com a R. Visconde de Inhaúma, a ~125 m do centro da praça no OSM |
| Teatro de Arena José Saffioti Filho | -21.8788, -47.85676 | -22.01581, -47.89347 | nome | POI do OSM "Teatro Municipal e de Arena", R. Sete de Setembro, 1735 (anexo ao Teatro Municipal) |
| Teatro Municipal Dr. Alderico Vieira Perdigão | -21.8788, -47.85676 | -22.01564, -47.89347 | nome | POI do OSM "Teatro Municipal", R. Sete de Setembro, 1735 |

## Outras cidades

- O fallback "cidade" de Ourinhos, Assis, Santa Cruz do Rio Pardo e Jacarezinho cai no centro urbano, então não há erro de centroide nessas cidades. Vixe Mais Um Bar (Assis) é o POI certo no OSM.
- Centro Cultural Tom Jobim: cidade → -22.9704, -49.86771 (nome). É o POI do OSM em R. Treze de Maio, 300.
- Teatro Roque Quagliato: cidade → -22.98347, -49.86991 (endereço). É o prédio do Colégio Santo Antônio, R. Arlindo Luz, 800.
- Endereço só preenchido no texto, sem mudar o ponto: Teatro Miguel Cury (R. Nove de Julho, 496; o ponto já estava certo) e Madame Guedes (Travessa Sorocabana, 79; o OSM não acha a travessa, o ponto segue como "cidade").
- As outras casas de Ourinhos com endereço e precisão "cidade" continuam como estavam: o Nominatim só devolve o meio da rua, sem o número.

## Campo novo `tipo`

Todas as 43 entradas têm `tipo`, um destes: bar, restaurante, teatro, cultural, casa de show, outro. A classificação seguiu a descrição no CSV, não o nome; por exemplo, "Sarau" é a Sarau Espetaria e virou "bar".
