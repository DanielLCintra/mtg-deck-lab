# Central de Otimização — movimentações entre decks

> Nenhuma movimentação é aplicada automaticamente. Use o dashboard para marcar cada uma como "Quero implementar", "Não quero implementar" ou "Preciso avaliar".

Regras respeitadas: só cartas das listas; cada carta física é usada em um único deck; toda movimentação retira a carta do deck de origem; identidade de cor, singleton e 100 cartas validados pelo script de build.

## R01 — Cortar Darksteel Angel (Anjos)

**Categoria:** Ajuste interno · **Prioridade:** Alta · **Na proposta do auditor:** sim

| Campo | Detalhe |
|---|---|
| Carta | Darksteel Angel |
| Origem | Anjos (Giada) |
| Destino | reserva / mesmo deck |
| Sinergia atual | Baixa. É um Anjo (conta para o tribal), mas custa 9 incolores e não interage com marcadores nem com ganho de vida. |
| Sinergia no destino | Não se aplica: a carta vai para a reserva. |
| Benefício | Deixa a lista legal (101 → 100) e alivia o topo de curva, que é o maior gargalo do deck. |
| Prejuízo | Perde-se uma segunda carta de 'não posso perder'. |
| Substitutos na origem | Herald of Eternal Dawn faz o mesmo papel por 7, com flash e corpo 6/6. |
| Impacto na curva | Remove uma carta de MV 9. O MV médio cai levemente. |
| Impacto na consistência e nas vitórias | Sobe um pouco: menos cartas mortas na mão no início do jogo. O potencial de vitória não muda. |
| Justificativa | Era o corte mais limpo entre as 8 cartas de MV 7+ por ter redundância direta no próprio deck. |
| Recomendação final | Cortar. |

## R02 — Trocar Secret Rendezvous (Anjos → Esper) por Teferi's Protection (Esper → Anjos)

**Categoria:** Interessante · **Prioridade:** Média · **Na proposta do auditor:** sim

| Campo | Detalhe |
|---|---|
| Carta | Secret Rendezvous ⇄ Teferi's Protection |
| Origem | Anjos (Giada) |
| Destino | Esper FF (Y'shtola) |
| Sinergia atual | Rendezvous nos Anjos: simétrica, dá 3 cartas a um oponente. Teferi's no Esper: boa, mas o deck já tem 6 counters, Farewell e não depende do tabuleiro. |
| Sinergia no destino | Rendezvous no Esper: MV 3 não-criatura dispara Y'shtola (2 de dano em cada oponente, +2 de vida). Com Narset, o oponente só compra 1; com Sheoldred, the Apocalypse, perde 2 por carta. Teferi's nos Anjos: é exatamente a proteção em massa que falta a um deck que vence pelo tabuleiro. |
| Benefício | Resolve a principal fraqueza dos Anjos (nenhuma proteção contra wipe) e transforma uma carta simétrica em assimétrica no Esper. |
| Prejuízo | O Esper perde sua resposta universal a ameaças fora do alcance de counter. Classificação oficial: Anjos B2→B3 (Clash) ao ganhar Teferi's Protection (Disruption); Esper permanece B3 com 2 GC. |
| Substitutos na origem | No Esper: 6 counters e Farewell continuam. Nos Anjos: Exemplar, Court of Grace, Vanquisher's Banner, Endless Atlas e Bonders' Enclave cobrem a compra. |
| Impacto na curva | Neutra: as duas cartas têm MV 3. |
| Impacto na consistência e nas vitórias | Anjos: sobem bastante em resiliência e conversão de vitórias contra mesas com wipes. Esper: perde um pouco de resiliência e ganha compra. |
| Justificativa | A troca é 1 por 1 e melhora os dois decks, mas altera o Commander Bracket oficial dos Anjos (Battlecruiser → Clash). Por isso é Interessante, não Altamente recomendada. |
| Recomendação final | Implementar se você aceita os Anjos no Bracket 3 — Clash. Senão, manter. |

## R03a — Cortar Dancer's Chakrams (Esper)

**Categoria:** Ajuste interno · **Prioridade:** Alta · **Na proposta do auditor:** sim

| Campo | Detalhe |
|---|---|
| Carta | Dancer's Chakrams |
| Origem | Esper FF (Y'shtola) |
| Destino | reserva / mesmo deck |
| Sinergia atual | Baixa. Y'shtola não é atacante; o equipamento só dá +2/+2 e lifelink. |
| Sinergia no destino | Vai para a reserva (opcionalmente para os Anjos, ver R03b). |
| Benefício | Um dos 3 cortes necessários para o Esper chegar a 100. |
| Prejuízo | Mínimo. Perde-se um pequeno ganho de vida para Vito. |
| Substitutos na origem | Authority of the Consuls, Kambal e a própria Y'shtola geram vida para Vito. |
| Impacto na curva | Remove uma carta de MV 4. |
| Impacto na consistência e nas vitórias | Neutra ou levemente positiva. |
| Justificativa | A carta de menor impacto no plano de controle. |
| Recomendação final | Cortar. |

## R03b — Dancer's Chakrams (reserva) no lugar de Sigil of the Empty Throne (Anjos)

**Categoria:** Interessante · **Prioridade:** Baixa · **Na proposta do auditor:** não (opcional) · **Depende de:** R03a

| Campo | Detalhe |
|---|---|
| Carta | Dancer's Chakrams |
| Origem | Esper FF (Y'shtola) |
| Destino | Anjos (Giada) |
| Sinergia atual | Baixa no Esper (ver R03a). |
| Sinergia no destino | Média. Equipada num Anjo, dá a Giada +2/+2 e lifelink ('Other commanders you control'), o que alimenta Righteous Valkyrie, Resplendent Angel e Cleric Class. O token Hero 1/1 não é Anjo. |
| Benefício | Troca uma carta de 5 manas sem efeito imediato por uma de 4 que já entra com corpo e gera vida todo combate. |
| Prejuízo | Sai Sigil, o único gerador de Anjos 4/4 ligado a encantamentos. O deck tem só 7 outros encantamentos. |
| Substitutos na origem | Court of Grace e Entreat the Angels continuam gerando Anjos. |
| Impacto na curva | Desce: MV 5 → MV 4. |
| Impacto na consistência e nas vitórias | Pequeno ganho em consistência. O potencial de vitória fica parecido. |
| Justificativa | Ganho real, porém pequeno. É preferência de estilo, não correção técnica. |
| Recomendação final | Opcional. Fora da proposta do auditor. |

## R04 — Cortar Mai, Scornful Striker (Esper)

**Categoria:** Ajuste interno · **Prioridade:** Alta · **Na proposta do auditor:** sim

| Campo | Detalhe |
|---|---|
| Carta | Mai, Scornful Striker |
| Origem | Esper FF (Y'shtola) |
| Destino | reserva / mesmo deck |
| Sinergia atual | Negativa. 'Whenever a player casts a noncreature spell, they lose 2 life' — você é quem mais conjura mágicas não-criatura na mesa. |
| Sinergia no destino | Não se aplica. Em Sheoldred ou Vampiros também seria simétrica e só alimentaria Exquisite Blood; não há vaga clara. |
| Benefício | Remove uma punição contra você mesmo e ajuda a chegar a 100. |
| Prejuízo | Perde-se um gatilho a mais para a compra de Y'shtola (perda de 4+ vida no turno). |
| Substitutos na origem | A própria Y'shtola, Kambal e Sheoldred já causam perda de vida. |
| Impacto na curva | Remove uma carta de MV 2. |
| Impacto na consistência e nas vitórias | Sobe: você deixa de perder vida a cada counter ou remoção. |
| Justificativa | Problema técnico, não preferência. |
| Recomendação final | Cortar. |

## R05 — Mover Syr Konrad, the Grim (Esper → Mono-preto)

**Categoria:** Altamente recomendada · **Prioridade:** Alta · **Na proposta do auditor:** sim · **Depende de:** R06

| Campo | Detalhe |
|---|---|
| Carta | Syr Konrad, the Grim |
| Origem | Esper FF (Y'shtola) |
| Destino | Mono-preto (Sheoldred) |
| Sinergia atual | Muito baixa. O Esper exila (Farewell), não tem sac outlets e quase não mói. |
| Sinergia no destino | Alta. Dispara com criaturas morrendo (Pox Plague, Smallpox, edicts), com cartas de criatura descartadas pelos oponentes (Necrogen Mists, Bottomless Pit, Liliana, Syphon Mind), com cartas de criatura saindo do seu cemitério (reanimação, Rise of the Dark Realms) e com Mindcrank forma uma cadeia de dano e moagem. |
| Benefício | Um motor de dano que conecta três subplanos do mono-preto (descarte, reanimação e simétricos). |
| Prejuízo | Esper: quase nenhum. É um dos 3 cortes necessários. Mono-preto: precisa da vaga de Gix (R06). |
| Substitutos na origem | No Esper, Sheoldred, Vito e Exsanguinate seguem como finalizadores. |
| Impacto na curva | Mono-preto: Gix (MV 3) sai e Konrad (MV 5) entra. O topo sobe um pouco. |
| Impacto na consistência e nas vitórias | Mono-preto: mais formas de converter os simétricos em dano. O potencial de vitória sobe. |
| Justificativa | Melhora clara do destino sem custo real para a origem. |
| Recomendação final | Implementar junto com R06. |

## R06 — Mover Gix, Yawgmoth Praetor (Mono-preto → Vampiros), no lugar de Ajani's Anguish

**Categoria:** Altamente recomendada · **Prioridade:** Alta · **Na proposta do auditor:** sim

| Campo | Detalhe |
|---|---|
| Carta | Gix, Yawgmoth Praetor |
| Origem | Mono-preto (Sheoldred) |
| Destino | Vampiros (Edgar) |
| Sinergia atual | Baixa. O mono-preto tem poucos atacantes. |
| Sinergia no destino | Alta. Vampiros atacam com muitos corpos evasivos (voadores, tokens da eminência, Bloodline Keeper); cada um que conecta pode virar uma carta. O deck tem lifelink e drenos para pagar a vida. |
| Benefício | Resolve a compra pouco sustentável dos Vampiros. |
| Prejuízo | Gix é simétrico: quando um oponente causa dano de combate a outro oponente, quem controla a criatura também pode comprar. Mono-preto perde um motor que raramente funcionava. |
| Substitutos na origem | No mono-preto: Phyrexian Arena, Tinybones e Sheoldred cobrem a compra; Konrad ocupa a vaga. |
| Impacto na curva | Vampiros: Ajani's Anguish (X+R) sai, Gix (MV 3) entra. Neutro. |
| Impacto na consistência e nas vitórias | Vampiros: ganham muito em vantagem de cartas e recuperação após wipes. |
| Justificativa | A carta é muito mais forte no destino, e a vaga sai de uma carta fraca dos Vampiros. |
| Recomendação final | Implementar. |

## R07 — Mover Syphon Mind (Golgari → Mono-preto), no lugar de Tinybones, the Pickpocket

**Categoria:** Altamente recomendada · **Prioridade:** Alta · **Na proposta do auditor:** sim

| Campo | Detalhe |
|---|---|
| Carta | Syphon Mind |
| Origem | Golgari (Skullbriar) |
| Destino | Mono-preto (Sheoldred) |
| Sinergia atual | Funcional. Compra ~3 em mesa de 4, mas não avança o plano Voltron. |
| Sinergia no destino | Muito alta. Cada descarte rival dispara Waste Not, Tinybones, Trinket Thief (fim do turno) e Tergrid (rouba cartas de permanente descartadas); com Konrad, cartas de criatura descartadas causam dano. Cada carta comprada ainda dá +2 de vida via Sheoldred. |
| Benefício | Troca o Tinybones mais fraco (depende de combate num deck com poucos atacantes) por uma carta que alimenta todo o pacote de descarte. |
| Prejuízo | Golgari perde uma fonte de compra. Mono-preto perde uma lendária (Tinybones Joins Up segue com cerca de 11). |
| Substitutos na origem | No Golgari: Dark Confidant, Phyrexian Arena, Night's Whisper, Snake Umbra, Armorcraft Judge e Feral Deathgorger. |
| Impacto na curva | Mono-preto: Pickpocket (MV 1) sai, Syphon (MV 4) entra. Golgari: a vaga vai para Scrounging Bandar (MV 2). |
| Impacto na consistência e nas vitórias | Mono-preto: mais vantagem de cartas e mais gatilhos do motor de descarte. Golgari: neutra. |
| Justificativa | Nenhuma das duas cartas que saem é peça de combo ou motor. Oppression, que era a vaga original, foi mantida por ser peça do motor de descarte com Tergrid. |
| Recomendação final | Implementar. |

## R08 — Cortar Embermouth Sentinel (Mono-verde)

**Categoria:** Ajuste interno · **Prioridade:** Alta · **Na proposta do auditor:** sim

| Campo | Detalhe |
|---|---|
| Carta | Embermouth Sentinel |
| Origem | Mono-verde (Ghalta) |
| Destino | reserva / mesmo deck |
| Sinergia atual | Baixa. Sem Dragão, só coloca um básico no topo do grimório. O deck tem só 2 Dragões. |
| Sinergia no destino | Vai para a reserva. Nenhum outro deck tem densidade de Dragões. |
| Benefício | Um dos 3 cortes necessários (103 → 100). |
| Prejuízo | Mínimo. |
| Substitutos na origem | O deck tem ramp abundante (Rampant Growth, Utopia Sprawl, Wolfwillow Haven, Sol Ring etc.). |
| Impacto na curva | Remove uma carta de MV 2. |
| Impacto na consistência e nas vitórias | Neutra. |
| Justificativa | A carta de menor impacto do deck. |
| Recomendação final | Cortar. |

## R09 — Mover Hydra Trainer (Mono-verde → Golgari), no lugar de Gardenize

**Categoria:** Altamente recomendada · **Prioridade:** Alta · **Na proposta do auditor:** sim

| Campo | Detalhe |
|---|---|
| Carta | Hydra Trainer |
| Origem | Mono-verde (Ghalta) |
| Destino | Golgari (Skullbriar) |
| Sinergia atual | Baixa. X é o número de marcadores nas suas permanentes, e o Ghalta tem poucos. |
| Sinergia no destino | Muito alta. Exaurindo ao atacar, dá +X/+X a Skullbriar, onde X inclui todos os marcadores dele. Cada ataque ampliado aumenta o dano de comandante. |
| Benefício | Pode encurtar em um ou dois turnos o relógio de 21 de dano de comandante. |
| Prejuízo | Ghalta perde um corpo de 2 manas com 1 de poder (pouco relevante para reduzir o custo de Ghalta). |
| Substitutos na origem | Ghalta não precisa repor: está com 103 e corta 3. |
| Impacto na curva | Golgari: Gardenize (MV 3) sai e Hydra Trainer (MV 2) entra. A curva desce. |
| Impacto na consistência e nas vitórias | Golgari: ganha velocidade e potencial de vitória. |
| Justificativa | Mesma carta, impacto muito maior no destino, custo quase zero na origem. |
| Recomendação final | Implementar. |

## R10 — Mover Scrounging Bandar (Mono-verde → Golgari), na vaga de Syphon Mind

**Categoria:** Altamente recomendada · **Prioridade:** Alta · **Na proposta do auditor:** sim · **Depende de:** R07

| Campo | Detalhe |
|---|---|
| Carta | Scrounging Bandar |
| Origem | Mono-verde (Ghalta) |
| Destino | Golgari (Skullbriar) |
| Sinergia atual | Baixa no Ghalta. |
| Sinergia no destino | Alta. Entra com 2 marcadores, ampliados por Hardened Scales, Kami, Ozolith, the Shattered Spire e Cursed Wombat. Na manutenção move os marcadores para Skullbriar, e mover marcadores é 'colocar', então os ampliadores disparam de novo. Também é um corpo que protege Skullbriar de edicts. |
| Benefício | Mais marcadores para o comandante e proteção contra 'sacrifique uma criatura'. |
| Prejuízo | Ghalta perde um corpo pequeno. |
| Substitutos na origem | Ghalta não precisa repor. |
| Impacto na curva | Golgari: Syphon Mind (MV 4) sai e Bandar (MV 2) entra. A curva desce. |
| Impacto na consistência e nas vitórias | Golgari: ganha velocidade e resiliência a edicts. |
| Justificativa | Encaixa no tema central do Golgari. |
| Recomendação final | Implementar junto com R07. |

## R11 — Cortar Formidable Commons (Golgari)

**Categoria:** Ajuste interno · **Prioridade:** Alta · **Na proposta do auditor:** sim

| Campo | Detalhe |
|---|---|
| Carta | Formidable Commons |
| Origem | Golgari (Skullbriar) |
| Destino | reserva / mesmo deck |
| Sinergia atual | Negativa. Entra desvirado só com planeswalker, e o deck não tem nenhum. |
| Sinergia no destino | Vai para a reserva. |
| Benefício | Deixa a lista legal (101 → 100) e leva o deck a 36 terrenos, adequado ao MV médio de 2,66. |
| Prejuízo | Uma fonte dual a menos. |
| Substitutos na origem | Vernal Fen, Blooming Marsh, Deathcap Glade, Jungle Hollow, Foggy Bottom Swamp, Crystal Grotto e Evolving Wilds. |
| Impacto na curva | Não se aplica (terreno). |
| Impacto na consistência e nas vitórias | Neutra ou positiva: tira um terreno que sempre entra virado. |
| Justificativa | Problema técnico. |
| Recomendação final | Cortar. |

## R12 — Golgari: trocar 5 Swamps por 5 Forests (18/10 → 13/15)

**Categoria:** Ajuste interno · **Prioridade:** Alta · **Na proposta do auditor:** sim

| Campo | Detalhe |
|---|---|
| Carta | Swamp → Forest |
| Origem | Golgari (Skullbriar) |
| Destino | reserva / mesmo deck |
| Sinergia atual | Base invertida: 10 Forests e 18 Swamps num deck com 43 símbolos verdes e 33 pretos. |
| Sinergia no destino | 15 Forests e 13 Swamps acompanham a proporção de símbolos e os requisitos (Unnatural Growth GGGG; Bear Umbra e Eternal Witness GG; Llanowar Elves e Hardened Scales no turno 1). |
| Benefício | O maior ganho de consistência disponível na coleção sem cartas novas. |
| Prejuízo | Nenhum dentro das listas, desde que existam básicos avulsos. |
| Substitutos na origem | Não se aplica. |
| Impacto na curva | Não se aplica. |
| Impacto na consistência e nas vitórias | Sobe bastante: menos mãos travadas em verde no início. |
| Justificativa | Problema técnico de base de mana. |
| Recomendação final | Implementar, se houver Forests avulsos. |

⚠️ **Pendência:** Exige 5 Forests básicos avulsos. Básicos não estão nas listas — confirme se você os tem.

## R13 — Cortar Slaughter Specialist (Vampiros)

**Categoria:** Ajuste interno · **Prioridade:** Alta · **Na proposta do auditor:** sim

| Campo | Detalhe |
|---|---|
| Carta | Slaughter Specialist |
| Origem | Vampiros (Edgar) |
| Destino | reserva / mesmo deck |
| Sinergia atual | Média-baixa. É Vampiro (dispara a eminência e recebe os lordes), mas o ETB dá um 1/1 a cada oponente: três bloqueadores contra um deck que vence atacando. |
| Sinergia no destino | Vai para a reserva. |
| Benefício | Deixa a lista legal (101 → 100) sem mexer no motor Bolas's Citadel + Aetherflux Reservoir. |
| Prejuízo | Um Vampiro de 2 manas a menos (um token a menos da eminência no início). |
| Substitutos na origem | Legion Lieutenant, Vampire Socialite, Starscape Cleric, Cordial Vampire e outros Vampiros de 2 manas. |
| Impacto na curva | Remove uma carta de MV 2. |
| Impacto na consistência e nas vitórias | Neutra. O ataque fica um pouco mais limpo. |
| Justificativa | Aetherflux Reservoir forma um motor com Bolas's Citadel; os dois ficam. Alternativa se preferir manter o Specialist: Rise of the Dark Realms (MV 9). |
| Recomendação final | Cortar. |

## R14 — Vampiros: trocar 2 Swamps por 2 Plains

**Categoria:** Ajuste interno · **Prioridade:** Média · **Na proposta do auditor:** sim

| Campo | Detalhe |
|---|---|
| Carta | Swamp → Plains |
| Origem | Vampiros (Edgar) |
| Destino | reserva / mesmo deck |
| Sinergia atual | Cerca de 10 terrenos geram W; Castle Ardenvale precisa de Plains e há só 3. |
| Sinergia no destino | Com 15 Swamps, 5 Plains e 4 Mountains, o preto continua dominante e o branco fica mais estável (Elspeth WW, Legion Lieutenant, Swords). |
| Benefício | Menos jogos travados em branco; Castle Ardenvale entra desvirado com mais frequência. |
| Prejuízo | Levemente menos B, sem impacto relevante com 15 Swamps. |
| Substitutos na origem | Não se aplica. |
| Impacto na curva | Não se aplica. |
| Impacto na consistência e nas vitórias | Sobe um pouco. |
| Justificativa | Ajuste fino de base de mana. |
| Recomendação final | Implementar, se houver Plains avulsos. |

⚠️ **Pendência:** Exige 2 Plains básicos avulsos. Básicos não estão nas listas — confirme se você os tem.

## R15 — Cortar Shatter the Sky (Elementais)

**Categoria:** Ajuste interno · **Prioridade:** Alta · **Na proposta do auditor:** sim

| Campo | Detalhe |
|---|---|
| Carta | Shatter the Sky |
| Origem | Elementais (Ashling) |
| Destino | reserva / mesmo deck |
| Sinergia atual | Negativa. Wipe simétrico de criaturas num tribal que vence com o tabuleiro. Ashling e as Incarnações também morrem. |
| Sinergia no destino | Vai para a reserva. |
| Benefício | Deixa a lista legal (101 → 100) e remove a carta que mais atrapalha o plano. |
| Prejuízo | Menos remoção em massa. O deck ainda tem Blasphemous Act (quase unilateral com poucos corpos próprios de baixo P/T) e remoção pontual (Shriekmaw, Path, Crib Swap, Reality Shift). |
| Substitutos na origem | Blasphemous Act, Shriekmaw, Path to Exile, Crib Swap, Reality Shift, Foundation Breaker. |
| Impacto na curva | Remove uma carta de MV 4. |
| Impacto na consistência e nas vitórias | Sobe: menos wipe que se volta contra você. |
| Justificativa | Único corte obrigatório do deck novo de Elementais. |
| Recomendação final | Cortar. |

## Manter onde está (avaliadas e descartadas)

| Carta | Deck atual | Destino considerado | Motivo |
|---|---|---|---|
| Akroma's Will | Vampiros (Edgar) | Anjos (Giada) | Seria ótima nos Anjos, mas é o finalizador e a proteção dos Vampiros. Mover enfraqueceria um deck para melhorar outro na mesma medida. |
| Cut a Deal | Anjos (Giada) | Esper FF (Y'shtola) | É a compra que os Anjos têm. O Esper já tem compra de sobra. |
| Howling Mine | Mono-preto (Sheoldred) | — | Conflita com o plano de mão vazia, mas é central para a punição por compra da Sheoldred. Escolha estratégica válida. |
| Scrawling Crawler | Mono-preto (Sheoldred) | — | Força compras na sua manutenção; com Bloodletter, a punição dobra. |
| Mindcrank | Mono-preto (Sheoldred) | — | Fraco sozinho, mas melhora muito com Syr Konrad (R05). |
| Sheoldred, the Apocalypse | Esper FF (Y'shtola) | Mono-preto (Sheoldred) | A cópia do Esper é um dos motores centrais lá. O mono-preto já a tem como comandante. |
| Rise of the Dark Realms | Mono-preto (Sheoldred) / Vampiros (Edgar) | — | Há uma cópia em cada deck e ambas cumprem papel de bomba de fim de jogo. |
| Day of Judgment | Anjos (Giada) | Esper FF (Y'shtola) | Simétrico num deck de tabuleiro, mas é a única reinicialização dos Anjos contra decks que os superam. Sem substituto nas listas. |
| Aetherflux Reservoir | Mono-preto (Sheoldred) / Vampiros (Edgar) | — | Peça de combo infinito com Exquisite Blood (nos dois decks) e com Bloodthirsty Conqueror (Vampiros), além do motor com Bolas's Citadel. Não separar. |
| Oppression | Mono-preto (Sheoldred) | — | Simétrica, mas é peça do motor de descarte com Tergrid, Waste Not e Tinybones. Não separar do pacote. |
| Exquisite Blood | Mono-preto (Sheoldred) / Vampiros (Edgar) | Esper FF (Y'shtola) | Com Vito, faria um combo infinito no Esper, mas sair de qualquer um dos dois decks quebraria combos que já funcionam lá (Sanguine Bond e Aetherflux no mono-preto; Blight-Priest, Starscape Cleric e Aetherflux nos Vampiros). |
| Vito, Thorn of the Dusk Rose | Esper FF (Y'shtola) | Mono-preto (Sheoldred) / Vampiros (Edgar) | Seria uma peça extra de combo com Exquisite Blood no mono-preto ou nos Vampiros, mas lá seria redundante, e no Esper é a principal ponte entre ganho de vida e dano. |
| Cloak of the Bat | Golgari (Skullbriar) / Mono-verde (Ghalta) | — | Há uma cópia em cada deck (é incolor). Nos dois é a fonte de voo e pressa do comandante. |
| Authority of the Consuls | Esper FF (Y'shtola) / Anjos (Giada) | — | Há uma cópia em cada deck e as duas rendem: no Esper alimenta Vito; nos Anjos prepara o ETB de Ob Nixilis. |
| Austere Command | Esper FF (Y'shtola) / Anjos (Giada) / Jeskai Convoke (Kasla) | — | Há uma cópia em cada deck. Nos Anjos e no Esper os modos ficam quase unilaterais; no Kasla é o wipe modular do precon. |
| The Locust God | Jeskai Convoke (Kasla) | Quarteto Fantástico | Com Mister Fantastic, Reed Richards (no Quarteto) formaria infinito catalogado no Spellbook. Mover o Locust God enfraqueceria demais o Kasla (motor central com Impact Tremors e Kykar). |
| Mister Fantastic, Reed Richards | Quarteto Fantástico | Jeskai Convoke (Kasla) | Melhor no Kasla com Locust God, mas sair deixa o Quarteto com 99 sem substituto bom nas listas. Fica. |
| Whirlwind of Thought | Jeskai Convoke (Kasla) / Quarteto Fantástico | — | Há uma cópia em cada deck. Nos dois rende: ambos conjuram muitas não-criaturas. |
| Ichor Elixir | Jeskai Convoke (Kasla) | — | Peso morto de Planechase, mas cortar sem substituto deixa o deck ilegal. Fica. |
