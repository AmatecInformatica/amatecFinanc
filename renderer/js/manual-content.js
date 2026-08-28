export const MANUAL_GRUPOS = [
  'Primeiros passos',
  'Cadastros',
  'Movimentações',
  'Consultas',
];

export const MANUAL_SECOES = [
  {
    id: 'primeiros-passos',
    grupo: 'Primeiros passos',
    titulo: 'Visão geral do sistema',
    palavrasChave: ['login', 'senha', 'menu', 'entrar', 'sair', 'início', 'sidebar'],
    conteudoHtml: `
      <p>O Amatec Financ é o sistema de controle financeiro da família/empresa.
      Tudo o que é lançado fica guardado no banco de dados da Amatec e pode
      ser consultado a qualquer momento, de qualquer lugar com internet.</p>
      <h4>Entrando no sistema</h4>
      <ol>
        <li>Abra o Amatec Financ.</li>
        <li>Informe seu <strong>usuário</strong> e <strong>senha</strong> cadastrados.</li>
        <li>Clique em <strong>Entrar</strong>.</li>
      </ol>
      <p>Se esqueceu a senha, peça para um administrador redefinir em
      <em>Envolvidos</em> (veja o manual de Envolvidos).</p>
      <h4>Navegando pelo menu</h4>
      <p>O menu lateral esquerdo dá acesso a todas as telas. O item ativo
      fica destacado em dourado. No topo da tela aparece seu nome e um
      círculo colorido com suas iniciais — essa é a cor usada para te
      identificar nos gráficos do Dashboard.</p>
      <h4>Saindo</h4>
      <p>Clique em <strong>Sair</strong>, no rodapé do menu lateral, para
      encerrar a sessão com segurança — principalmente se o computador é
      compartilhado com outras pessoas da família.</p>
      <p><strong>Importante:</strong> todo cadastro, lançamento, alteração
      ou exclusão feito no sistema fica registrado com seu nome e data/hora
      — veja a seção Auditoria.</p>
    `,
  },
  {
    id: 'cartoes',
    grupo: 'Cadastros',
    titulo: 'Cartões',
    palavrasChave: ['cartão', 'crédito', 'fatura', 'fechamento', 'vencimento', 'limite', 'bandeira'],
    conteudoHtml: `
      <p>Cadastre aqui todos os cartões de crédito usados pela família. Cada
      cartão gera faturas automaticamente conforme você lança compras
      parceladas nele.</p>
      <h4>Criando um cartão</h4>
      <ol>
        <li>Vá em <strong>Cartões</strong> e clique em <strong>+ Novo cartão</strong>.</li>
        <li>Preencha nome, bandeira, banco e, se quiser, o envolvido titular.</li>
        <li><strong>Dia de fechamento</strong>: dia do mês em que a fatura fecha.
        Compras feitas até esse dia entram na fatura do mês corrente; depois
        dele, entram na fatura do mês seguinte.</li>
        <li><strong>Dia de vencimento</strong>: dia em que a fatura vence e deve
        ser paga.</li>
        <li>Informe o limite (opcional, só para controle) e salve.</li>
      </ol>
      <p>As faturas de cada cartão aparecem automaticamente em
      <em>Calendário</em> assim que você lança uma compra parcelada nele —
      não é preciso criar a fatura manualmente.</p>
    `,
  },
  {
    id: 'bancos',
    grupo: 'Cadastros',
    titulo: 'Bancos e saldo em conta',
    palavrasChave: ['banco', 'conta', 'saldo', 'caixa', 'carteira', 'dinheiro', 'pix', 'ted', 'custo fixo', 'débito automático'],
    conteudoHtml: `
      <p>Aqui ficam as contas reais da família — contas correntes, poupanças,
      investimentos e também o <strong>dinheiro em espécie</strong> (cadastrado
      como uma conta do tipo "Carteira"). É diferente de <em>Origens</em>, que
      é sobre de onde vem uma receita (cliente, salário etc.), não sobre onde
      o dinheiro está guardado.</p>
      <h4>Aba Contas</h4>
      <ol>
        <li>Clique em <strong>+ Nova conta</strong>.</li>
        <li>Escolha o tipo (Conta corrente, Poupança, Carteira, Investimento
        ou Outro).</li>
        <li>Informe o <strong>saldo inicial</strong> — a partir dele o sistema
        calcula o saldo atual automaticamente, somando receitas recebidas e
        subtraindo despesas pagas por Dinheiro, Pix, TED ou débito
        automático naquela conta.</li>
      </ol>
      <p>O card no topo da tela mostra o <strong>saldo total</strong> somando
      todas as contas ativas.</p>
      <h4>Aba Custos fixos</h4>
      <p>Use para contas recorrentes, tipo assinaturas ou conta de luz.</p>
      <ol>
        <li>Clique em <strong>+ Novo custo fixo</strong>, escolha a conta que
        paga, o dia de vencimento e o envolvido responsável.</li>
        <li>Marque <strong>Débito automático</strong> se o banco desconta
        sozinho — nesse caso, o sistema já lança o mês como pago
        automaticamente quando você entra no sistema. Se não marcar, o
        lançamento do mês aparece em aberto em <em>Lançamentos</em>
        aguardando você confirmar o pagamento.</li>
      </ol>
    `,
  },
  {
    id: 'envolvidos',
    grupo: 'Cadastros',
    titulo: 'Envolvidos (usuários) — acesso restrito',
    palavrasChave: ['usuário', 'envolvido', 'admin', 'administrador', 'senha', 'login', 'permissão'],
    conteudoHtml: `
      <p><strong>Esta tela só aparece para administradores.</strong> Aqui se
      cadastram as pessoas que usam o sistema — cada "Envolvido" é também um
      login (usuário + senha).</p>
      <h4>Criando um novo usuário</h4>
      <ol>
        <li>Vá em <strong>Envolvidos</strong> → <strong>+ Novo envolvido</strong>.</li>
        <li>Preencha nome, usuário e senha.</li>
        <li>Escolha uma cor de identificação — ela aparece no avatar da
        pessoa e nos gráficos do Dashboard.</li>
        <li>Marque <strong>Administrador</strong> só se essa pessoa também
        precisa cadastrar usuários e ver a Auditoria.</li>
        <li>Escolha <strong>"Quando cobrar reembolso"</strong> — define se os
        reembolsos dessa pessoa (veja o manual de Reembolsos) contam pela
        data da parcela/fatura ou pela data da compra.</li>
      </ol>
      <p>Para trocar a senha de alguém, edite o envolvido e preencha o campo
      de senha — se deixar em branco, a senha atual é mantida.</p>
      <p><strong>Atenção:</strong> o sistema não deixa remover o status de
      administrador nem desativar/excluir o último administrador ativo, para
      não travar o acesso de ninguém ao sistema.</p>
    `,
  },
  {
    id: 'origens',
    grupo: 'Cadastros',
    titulo: 'Origens',
    palavrasChave: ['origem', 'fonte', 'cliente', 'receita'],
    conteudoHtml: `
      <p>Origem é a <strong>fonte de uma receita</strong> — de onde o dinheiro
      vem. Pode ser um cliente, um contrato, uma atividade (ex: "Frango
      caipira", "Laboratório", nome de um cliente etc.). É usada só para
      classificar receitas, não é uma conta bancária (isso é o cadastro de
      <em>Bancos</em>).</p>
      <ol>
        <li>Vá em <strong>Origens</strong> → <strong>+ Nova origem</strong>.</li>
        <li>Dê um nome, escolha o tipo e, se quiser, uma descrição.</li>
      </ol>
      <p>Depois, ao cadastrar uma receita, você pode vincular a origem certa
      para saber depois, nos relatórios, quanto veio de cada fonte.</p>
    `,
  },
  {
    id: 'lancamentos',
    grupo: 'Movimentações',
    titulo: 'Lançamentos (despesas)',
    palavrasChave: ['lançamento', 'despesa', 'compra', 'parcela', 'cartão', 'pix', 'dinheiro', 'ted', 'rateio', 'dividir', 'reembolso'],
    conteudoHtml: `
      <p>É aqui que se registra todo gasto — no cartão, em dinheiro, Pix ou
      TED.</p>
      <h4>Passo a passo</h4>
      <ol>
        <li>Vá em <strong>Lançamentos</strong> → <strong>+ Novo lançamento</strong>.</li>
        <li>Preencha descrição, categoria (livre, ex: Mercado, Lazer), valor
        e data da compra.</li>
        <li>Marque um ou mais <strong>envolvidos</strong> em "Divisão do
        gasto" — quem participou daquela despesa. Isso é o que permite ver
        "quanto cada pessoa gastou" no Dashboard e nos Relatórios.</li>
        <li>Em <strong>Forma de pagamento</strong>:
          <ul>
            <li><strong>Cartão</strong>: escolha o cartão e o número de
            parcelas. O sistema calcula sozinho em quais faturas cada
            parcela cai, considerando o dia de fechamento do cartão.</li>
            <li><strong>Dinheiro, Pix ou TED</strong>: escolha de qual
            <em>conta</em> (Banco) o dinheiro saiu. Esses pagamentos entram
            como já pagos na hora, e o saldo da conta já cai imediatamente.</li>
          </ul>
        </li>
      </ol>
      <h4>Dividindo o gasto entre várias pessoas</h4>
      <p>Marque mais de um envolvido pra dividir uma despesa. Por padrão o
      sistema usa <strong>divisão automática</strong> (divide igual entre
      todos os marcados). Clique em <strong>Rateio manual</strong> pra
      digitar o valor exato de cada pessoa — a soma precisa bater com o
      valor total antes de salvar.</p>
      <h4>Marcando reembolso</h4>
      <p>Em cada participante do rateio, marque <strong>"Tem reembolso"</strong>
      quando aquela pessoa precisa te devolver o valor (ex: você emprestou o
      cartão). Pode reembolsar o valor cheio da fatia dela ou só uma parte —
      edite o campo de valor que aparece. Isso alimenta a tela de
      <em>Reembolsos</em>.</p>
      <h4>Acompanhando as parcelas</h4>
      <p>Clique em <strong>Parcelas</strong>, na linha do lançamento, para ver
      cada parcela, o mês de referência, vencimento e status (paga/aberta),
      além do rateio completo daquele lançamento. Dá pra marcar uma parcela
      como paga (ou reabrir) manualmente ali.</p>
    `,
  },
  {
    id: 'projecao',
    grupo: 'Consultas',
    titulo: 'Projeção',
    palavrasChave: ['projeção', 'previsão', 'futuro', 'fatura futura', 'quanto vou gastar', 'quanto vou receber', 'saldo futuro'],
    conteudoHtml: `
      <p>Painel pra planejar os próximos meses, com duas abas.</p>
      <h4>Faturas por cartão</h4>
      <p>Escolha um cartão e veja todas as faturas dele em ordem — as já
      pagas, a atual (destacada) e as futuras já geradas pelas compras
      parceladas em aberto.</p>
      <h4>Projeção financeira</h4>
      <p>Escolha o mês/ano inicial e quantos meses à frente projetar (6, 12
      ou 24). Pra cada mês, mostra:</p>
      <ul>
        <li><strong>Receitas previstas</strong>: receitas fixas (repetidas
        todo mês) somadas às avulsas já com data marcada naquele mês.</li>
        <li><strong>Despesas previstas</strong>: parcelas de cartão e outros
        lançamentos já registrados para aquele mês, mais uma estimativa dos
        custos fixos ativos que ainda não foram gerados (a nota "inclui...
        previsto" avisa quando isso acontece).</li>
        <li><strong>Reembolsos a receber</strong> pendentes naquele mês.</li>
        <li><strong>Saldo do mês</strong> e <strong>saldo acumulado</strong>,
        mês a mês, também no gráfico.</li>
      </ul>
      <p>Se o saldo acumulado for ficando negativo, é sinal de que as
      despesas já comprometidas (ou os custos fixos) estão maiores que as
      receitas cadastradas pra esse período.</p>
    `,
  },
  {
    id: 'reembolsos',
    grupo: 'Consultas',
    titulo: 'Reembolsos',
    palavrasChave: ['reembolso', 'saldo a receber', 'cobrar', 'devolver', 'emprestei'],
    conteudoHtml: `
      <p>Mostra quanto cada pessoa te deve de volta — despesas marcadas como
      "Tem reembolso" na hora do lançamento (ex: você pagou algo que era pra
      outra pessoa, emprestou o cartão etc.).</p>
      <h4>Quando o reembolso aparece</h4>
      <p>Depende da preferência de cada envolvido, configurada no cadastro
      dele em <em>Envolvidos</em>:</p>
      <ul>
        <li><strong>Na data de cada parcela/fatura</strong> (padrão): numa
        compra parcelada, o reembolso de cada mês só aparece quando aquela
        parcela realmente vence — reflete seu fluxo de caixa real.</li>
        <li><strong>Na data da compra</strong>: o valor reembolsável inteiro
        aparece de uma vez, no mês em que a compra foi feita.</li>
      </ul>
      <h4>Dando baixa</h4>
      <ol>
        <li>Filtre por envolvido (ou deixe "Consolidado" pra ver todo
        mundo) e por período.</li>
        <li>O card no topo mostra o total pendente.</li>
        <li>Quando a pessoa te devolver o dinheiro, clique em
        <strong>Marcar recebido</strong> na linha correspondente.</li>
      </ol>
    `,
  },
  {
    id: 'receitas',
    grupo: 'Movimentações',
    titulo: 'Receitas',
    palavrasChave: ['receita', 'salário', 'entrada', 'fixa', 'avulsa', 'recebimento'],
    conteudoHtml: `
      <p>Cadastre aqui o dinheiro que entra — salário, pagamento de cliente,
      qualquer entrada.</p>
      <ol>
        <li>Vá em <strong>Receitas</strong> → <strong>+ Nova receita</strong>.</li>
        <li>Escolha o tipo:
          <ul>
            <li><strong>Fixa</strong>: se repete todo mês (ex: salário). Informe
            o dia do recebimento e a <strong>data de início</strong> da
            recorrência (usada para calcular o saldo das contas
            corretamente).</li>
            <li><strong>Avulsa</strong>: acontece uma vez só. Informe a data
            exata do recebimento.</li>
          </ul>
        </li>
        <li>Selecione o envolvido, a origem (opcional, de onde vem o
        dinheiro) e a conta (Banco) onde o valor cai.</li>
      </ol>
    `,
  },
  {
    id: 'calendario',
    grupo: 'Consultas',
    titulo: 'Calendário',
    palavrasChave: ['calendário', 'vencimento', 'fatura', 'paga', 'aberta'],
    conteudoHtml: `
      <p>Mostra, mês a mês, o vencimento de cada fatura de cartão, com a cor
      do cartão e o status (paga ou em aberto).</p>
      <ol>
        <li>Use <strong>‹ Anterior</strong> / <strong>Próximo ›</strong> para
        navegar entre os meses.</li>
        <li>Clique no nome do cartão dentro de um dia para alternar o status
        da fatura entre paga e em aberto.</li>
      </ol>
    `,
  },
  {
    id: 'dashboard',
    grupo: 'Consultas',
    titulo: 'Dashboard',
    palavrasChave: ['dashboard', 'gráfico', 'painel', 'resumo', 'filtro'],
    conteudoHtml: `
      <p>Painel geral com os números do período selecionado.</p>
      <ul>
        <li><strong>Período</strong>: mensal, semestral ou anual, a partir do
        mês/ano escolhido.</li>
        <li><strong>Envolvido</strong>: filtra tudo para mostrar só os gastos
        de uma pessoa.</li>
        <li>Cards no topo: total do período, total já pago, total em aberto
        e saldo somado de todas as contas (Bancos).</li>
        <li>Gráfico de evolução: tendência de gastos mês a mês.</li>
        <li>Anel de participação por envolvido: quanto cada pessoa
        representa do total gasto.</li>
        <li>Gráfico por cartão: gasto de cada cartão no período.</li>
      </ul>
    `,
  },
  {
    id: 'relatorios',
    grupo: 'Consultas',
    titulo: 'Relatórios',
    palavrasChave: ['relatório', 'consolidado', 'exportar', 'csv', 'excel'],
    conteudoHtml: `
      <p>Relatório detalhado, lançamento por lançamento, incluindo tanto
      faturas já pagas quanto as que ainda vão vencer.</p>
      <ol>
        <li>Escolha o período (mês/ano e mensal, semestral ou anual).</li>
        <li>Deixe o filtro de envolvido em <strong>"Consolidado (todos)"</strong>
        para ver o total geral agrupado por pessoa, ou escolha uma pessoa
        específica para ver só o gasto dela.</li>
        <li>Clique em <strong>Exportar CSV</strong> para baixar a lista e
        abrir no Excel.</li>
      </ol>
    `,
  },
  {
    id: 'auditoria',
    grupo: 'Consultas',
    titulo: 'Auditoria — acesso restrito',
    palavrasChave: ['auditoria', 'log', 'histórico', 'quem alterou', 'rastreabilidade', 'admin'],
    conteudoHtml: `
      <p><strong>Esta tela só aparece para administradores.</strong> Mostra o
      histórico completo de tudo que foi criado, alterado ou excluído no
      sistema, com data/hora e quem fez.</p>
      <ol>
        <li>Filtre por tabela (ex: só Cartões), por envolvido ou por
        período.</li>
        <li>Clique em <strong>Ver alterações</strong> numa linha para ver
        exatamente quais campos mudaram — o valor antes e depois de cada
        um.</li>
      </ol>
      <p>Isso garante rastreabilidade total: sempre dá pra saber quem mexeu
      em qualquer informação do sistema.</p>
    `,
  },
];
