# Dúvidas — Fase 1, leva 1

Dúvidas de experiência que o plano não respondia. Em cada uma: o que, onde,
o que foi escolhido (a opção mais simples) e por quê. O Gabriel responde depois.

## Navegação e telas

1. **Como se chega ao Dia?** (navegação)
   A navegação tem Hoje, Agenda, Tarefas e Mais; o Dia não está nela.
   *Escolhi:* botão "Abrir a planilha" no Hoje, e a Agenda fica marcada como
   ativa quando o Dia está aberto (no plano, "clicar no dia da agenda abre a
   planilha dele"). *Por quê:* não acrescenta um quinto item à barra.

2. **Quais metas aparecem no Hoje?** (Hoje)
   *Escolhi:* só as que valem no dia (Estudos seg–sex não aparece no domingo),
   mais as semanais (Treino 3×, Dieta 6 de 7) com o acumulado da semana.
   *Por quê:* é o que o saldo considera. Talvez valha mostrar as que não valem
   hoje de forma apagada.

3. **De onde veio a dívida** (Hoje, cartão da meta)
   *Escolhi:* "30 pág. + 15 pág. que ficou de ontem"; se a última ocorrência não
   foi ontem, "de sexta"; em metas semanais, "da semana passada".

4. **O checklist inclui o que já foi feito?** (Hoje)
   *Escolhi:* sim; os itens feitos descem para o fim da lista, marcados. Blocos
   registrados sem planejamento (direto pelo + Registrar) não entram, porque o
   checklist é de "blocos planejados". Metas entram com marcação automática
   (não dá para marcar uma meta à mão).

5. **Planilha do dia: grupos lado a lado** (Dia, computador)
   Como o grupo abre e fecha com animação de largura, os grupos repetíveis
   ficam lado a lado, cada um com a sua tabela, com rolagem horizontal.
   *Escolhi:* o primeiro grupo começa aberto e os outros fechados; o estado não
   é lembrado entre visitas. A ficha do dia fica numa faixa única no topo.
   Fechado, o grupo mostra o resumo de cada campo; aberto, há uma linha "Total"
   com o mesmo resumo.

6. **O resumo conta o planejado?** (Dia)
   *Escolhi:* não; só entradas realizadas. O fechado mostra "N planejadas" à parte.

7. **Editar célula de entrada planejada** (Dia)
   *Escolhi:* muda o valor planejado (a entrada continua planejada). Para
   registrar o que foi feito, usa-se Feito ou Ajustar.

8. **No celular, tocar numa entrada** (Dia, cartões)
   *Escolhi:* abre a Folha de edição (com Excluir). Blocos planejados mostram
   Feito / Ajustar / Não fiz direto no cartão. Só um cartão de grupo aberto por vez.

## Registrar

9. **Horário ao registrar** (+ Registrar)
   *Escolhi:* opcional e vazio por padrão; sem horário a entrada não vira bloco.
   O fim é calculado pela duração.

10. **Valor padrão "último usado"** (+ Registrar)
    *Escolhi:* vem só de entradas **realizadas** (o planejado de amanhã não conta).
    O Tempo de Estudos tem padrão fixo de 1h, para registrar em 3 toques.

11. **Ficha registrada duas vezes no mesmo dia** (+ Registrar)
    *Escolhi:* completa a mesma entrada (a ficha tem uma por dia).

12. **Número puro numa duração** (editor de duração)
    *Escolhi:* "45" = 45 minutos; "1,5" = 1h30. Há atalhos 30min / 1h / 1h30 / 2h.

13. **Seleção no formulário** (+ Registrar)
    *Escolhi:* todas as opções à vista como chips (um toque), em vez de abrir
    uma lista. Na célula da planilha continua a lista pesquisável.

## Metas e saldo

14. **Política das metas de exemplo**
    O plano só diz "saldo ligado" em Estudos. *Escolhi:* Estudos só dívida, teto
    +2h; Leitura só dívida, teto +15 páginas (o padrão da decisão 0002 é só
    dívida); Água sem saldo; Treino e Dieta (semanais, contagem) sem saldo.

15. **Folga em meta semanal**
    *Escolhi:* a folga só vale para metas diárias; a meta semanal não diminui.
    Precisa de regra (descontar dias? ignorar?).

16. **Banco de horas** — o crédito também respeita o teto por ocorrência e não
    deixa a meta do dia abaixo de zero.

## Tarefas

17. **Concluir tarefa tem Desfazer?** *Escolhi:* sim, como no excluir.
18. **Tarefa repetida** — o modelo do plano prevê, mas ficou fora desta leva
    (sem tela para criar). Feitas ficam numa seção recolhida no fim.
19. **Prazo padrão de uma tarefa nova** — *Escolhi:* hoje, com atalhos Hoje /
    Amanhã e o calendário; dá para tirar a data.

## Técnicas (para conferir)

20. **shadcn sem a CLI** — o registro do shadcn estava bloqueado na rede desta
    sessão; os componentes foram escritos à mão seguindo o código do shadcn
    (Tailwind v4, pacote `radix-ui`). Dá para trocá-los pelos da CLI depois.
21. **Atraso simulado** — leituras levam 300–800 ms para os skeletons
    aparecerem, mas logo depois de uma escrita não há atraso, para a resposta
    ao toque ser imediata (como será com o banco local).
22. **Ícone** — ampulheta de traço, branca sobre fundo `#0e0e0e`, provisória.

---

# Dúvidas — Fase 2: editar no lugar

23. **Excluir um grupo** (Dia, editar grupo)
    *Escolhi:* não há "excluir grupo"; há **"Tirar deste período"**, que esconde
    o grupo do período do dia, com Desfazer. O que foi registrado fica (0003).
    Ele volta pela tela Períodos (marcando o grupo).

24. **Grupo novo entra em qual período?** *Escolhi:* só no período do dia em
    que foi criado. Nos outros, liga-se pela tela Períodos.

25. **Grupo novo começa vazio?** *Escolhi:* já com um campo, para servir na hora:
    "várias por dia" ganha **Tempo** (duração); "uma por dia" ganha **Feito?**
    (sim/não). Receitas prontas no "+ Grupo" ficam para o assistente.

26. **Mudar o tipo de uma coluna** *Escolhi:* não deixa; o tipo é escolhido ao
    criar. Mudar depois quebraria o que já foi anotado (um texto não vira duração).

27. **Excluir coluna** *Escolhi:* some da planilha com Desfazer; os valores
    continuam guardados nas entradas. Ainda não há onde ver colunas excluídas
    (seria a "Biblioteca de campos").

28. **Tirar uma opção de seleção** *Escolhi:* sai da lista na hora, sem
    Desfazer. Entradas que tinham essa opção mostram a célula vazia. Precisa de
    regra (impedir quando está em uso? arquivar?).

29. **Mudar o valor de uma meta** *Escolhi:* vale **de hoje em diante**; os dias
    anteriores continuam com o valor antigo, e a dívida já formada não muda
    (vigência da meta, decisão 0002). Não dá para escolher outro dia de início.

30. **Meta nova** *Escolhi:* entra no período de hoje e vale desde o início dele.
    Soma para duração e número; para os outros tipos, conta quantas vezes.
    Filtro por opção (ex.: "4h só de Cálculo") ainda não tem tela.

31. **Linguagem do saldo** *Escolhi:* "E se faltar?" com **Esquece** (sem saldo),
    **Volta depois** (só dívida) e **Banco de horas**, e "Cobrar no máximo X a mais".

32. **Período novo** *Escolhi:* nome, início, fim e "copiar grupos e metas de"
    (o atual por padrão), como pede a 0003. Metas copiadas começam com o valor
    que valia no início do período novo. Sobreposição é recusada com o nome do
    outro período.

33. **Folga** *Escolhi:* botão "Folga" no cabeçalho do Dia, com Desfazer, sem pedir motivo.

34. **Ordem das colunas** *Escolhi:* setas subir/descer na Folha do grupo.
    Arrastar o cabeçalho na planilha fica para depois.

---

# Dúvidas — Fase 1, leva 2: cronômetro, virar a ampulheta, agenda

35. **Cronômetro: um por vez.** *Escolhi:* começar outro para e salva o que
    estava rodando (sem perguntar).

36. **Começar no grupo** (sem bloco planejado) *Escolhi:* cria uma sessão já com
    os valores padrão (a última matéria usada) e o horário de agora. Descartar
    apaga essa sessão; num bloco planejado, descartar só para o relógio.

37. **Parar** *Escolhi:* o tempo vai para o primeiro campo de duração do grupo e
    o horário real (início e fim) substitui o planejado. Grupos sem duração só
    ganham o horário.

38. **Feito com o cronômetro rodando** *Escolhi:* enquanto roda, o bloco só
    mostra **Parar** com o tempo; Feito/Ajustar/Não fiz voltam depois.

39. **Virar a ampulheta: quando aparece** *Escolhi:* botão sempre no cabeçalho
    do Hoje e, depois das 18h, um convite no topo. O lembrete de verdade é da fase 6.

40. **Virar: o que passa para amanhã** *Escolhi:* mostra as metas de amanhã que
    terão dívida (meta base + o que ficou), calculado como se hoje já tivesse
    terminado.

41. **Agenda: blocos sem horário** *Escolhi:* não aparecem na grade; a faixa de
    dia inteiro diz "N sem horário" com link para o dia.

42. **Tarefas na agenda** *Escolhi:* na faixa de dia inteiro, com caixa para
    concluir ali mesmo. As atrasadas aparecem no dia de hoje, em vermelho.

43. **Cor dos eventos** *Escolhi:* azul da paleta, com barra lateral, para
    separar eventos (compromissos) de blocos (planejado contorno, realizado
    preenchido, que ficam em cinza).

---

# Dúvidas — Fase 2: onboarding e assistente

44. **Conta nova começa vazia** *Escolhi:* não semeia mais as 7 receitas; o app
    abre as boas-vindas quando o espaço não tem nenhum grupo. Contas que já
    existem (com as receitas semeadas antes) não veem o onboarding.

45. **Onboarding: período especial** *Escolhi:* se preenchido, cria o período e
    os grupos e metas valem nele **e** no padrão (fora dele a vida continua).

46. **Onboarding: "E se faltar?" desligado** *Escolhi:* todas as metas ficam
    "sem saldo"; dá para ligar depois em cada uma.

47. **Assistente: "Vale só para as Férias ou para sempre?"** só aparece quando
    hoje está num período nomeado. "Sempre" liga o grupo e a meta em todos os
    períodos, inclusive o padrão.

48. **Assistente sem internet** busca por nome e palavras das receitas
    (14 receitas). Texto que não acha nada vira "Outra coisa": um grupo com
    Tempo, que se ajusta na proposta. IA para pedidos livres continua guardada
    (plano, seção 13).

49. **Assistente: receita repetida** *Escolhi:* esconde da lista as receitas cujo
    nome já existe como grupo; ainda dá para criar pelo texto livre.

---

# Dúvidas — Fase 4: planejamento

50. **Arrastar só com o mouse.** No toque, arrastar é rolar a agenda; no
    celular, mudar o horário continua pela Folha (Editar). Arrastar com o dedo
    (toque longo) pode vir depois.

51. **Arrastar muda dia e horário, não a duração.** Redimensionar o bloco pela
    borda fica para depois.

52. **Modelos guardam planejados e feitos.** O que foi feito vira o plano do
    modelo; "não fiz" fica de fora. Aplicar a semana pula os dias que já
    passaram. Aplicar não apaga o que já estava planejado (soma).

53. **Aviso de cobertura** só para metas de atividades (grupos de várias
    vezes por dia): água e dieta não se planejam em blocos. Nos dias futuros
    conta a meta base; a dívida é cobrada na próxima vez (hoje).

---

# Dúvidas — Fase 5: gráficos e revisões

54. **Um gráfico por meta, não um painel de todas.** Os filtros (meta e
    intervalo: 2 semanas, 8 semanas, 6 meses) ficam numa linha acima. No
    celular os dois gráficos deslizam lado a lado; no computador ficam juntos.

55. **Planejado × feito em colunas, saldo em linha.** Feito é a coluna cheia,
    planejado é o contorno tracejado e a meta é um traço na cor de atenção.
    No saldo, a parte abaixo de zero ganha um véu: é a dívida que volta. Todo
    gráfico tem "Tabela" com os mesmos números em texto.

56. **A mesma meta em vários períodos** (ex.: Estudar no semestre e nas
    férias) vira uma série só, juntando pelo nome e pelo campo.

57. **Revisão da semana** vai de domingo a sábado. Compara os totais por grupo
    com a semana anterior; metas que ainda não valeram na semana (ex.: domingo
    sem meta de estudo) aparecem como "ainda não valeu". As fichas mostram o
    mesmo resumo do rodapé da planilha (média, contagem, sim/não).

---

# Dúvidas — Fase 6: lembretes

58. **Só blocos planejados com horário** geram o lembrete "antes de cada bloco"
    (os da planilha sem horário não). Eventos da agenda ainda não avisam.

59. **Antecedência única** para todos os blocos (na hora, 5, 10, 15 ou 30 min).
    Por grupo (ex.: treino 30 min antes) pode vir depois.

60. **O convite da noite sai todo dia**, mesmo sem blocos abertos. Dá para
    pular quando não há nada para fechar, se incomodar.

61. **Lembretes valem para todos os aparelhos inscritos** do espaço. Desligar
    um aparelho não desliga os outros nem apaga as preferências.

---

# Dúvidas — cores (decisão 0012)

62. **Oito cores para os grupos.** Com mais de oito grupos, cores se repetem;
    o ícone e o nome continuam diferenciando.

63. **Bloco que passou sem fechar** aparece tracejado com "passou · fechar?".
    Não muda sozinho para "não fiz": quem decide é você, no bloco ou ao Virar
    a ampulheta.

64. **Ctrl+B (⌘B no Mac)** recolhe e abre a barra lateral em qualquer tela; a
    escolha fica guardada no aparelho. Em campos de texto rico (nenhum hoje),
    o atalho fica com o negrito.

65. **Colunas das receitas**: no assistente e nas boas-vindas, tocar numa
    coluna abre o nome e, nas listas, as opções (tirar, renomear, acrescentar
    e escolher a cor). Tirar a coluna inteira continua no ×.

66. **Planilha do Dia empilhada**: os grupos ficam um embaixo do outro na
    largura toda. Abrem sozinhos os que têm algo no dia; os outros mostram o
    resumo numa linha. Tabelas mais largas que a tela rolam dentro do grupo.

67. **Virar a ampulheta de outro dia**: setas e calendário no topo; não deixa
    escolher dia futuro. Antes das 5h começa pelo dia de ontem.

68. **Grupos e colunas** (Mais): o lugar para mudar matérias, tipos de treino,
    cores e ícones sem abrir a planilha. Tirar um grupo do período continua no
    próprio grupo; apagar grupo de vez ainda não existe (os dados ficariam
    órfãos).

69. **Bloco diz qual é**: o título do bloco na agenda é a opção (Cálculo, Push 1,
    Sapiens), com um ponto e a faixa da esquerda na cor da opção; o fundo
    continua na cor do grupo. A nota (Conteúdo, O que fiz) aparece quando cabe.
    Bloco planejado sem opção escolhida continua com o nome do grupo.

70. **Deixar de acompanhar** um grupo tira de todos os períodos e desliga as
    metas dele (com Desfazer). O grupo e o que foi registrado ficam; ele aparece
    em Mais → Grupos e colunas → Não acompanhados. "Acompanhar de novo" põe no
    período de hoje, sem as metas antigas.

71. **Duração em horas e minutos**: o editor de tempo tem uma fileira de horas
    (0 a 8h) e uma de minutos (0, 5, 10, 15, 20, 30, 40, 45, 50) que se
    combinam (2h + 30 = 2h30). Digitando, um número sozinho até 12 é lido como
    horas ("2" = 2h) e acima como minutos ("45" = 45min); "1h30", "1:30" e
    "1,5" continuam valendo. Na planilha, o editor de tempo fica aberto até
    tocar fora, para dar os dois toques.

72. **Reabrir**: um bloco feito ou "não fiz" volta a ser planejado — desmarcando
    no checklist do Hoje, pelo botão Reabrir (na linha da planilha, no cartão do
    celular e no bloco da agenda) ou em Editar → Reabrir. O realizado é
    apagado; num registro avulso (sem plano), o que foi feito vira o plano.
