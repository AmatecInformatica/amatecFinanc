// Gera o PPTX de treinamento a partir dos prints em scripts/shots/.
// Setup (rodar uma vez antes, num diretório separado ou aqui mesmo):
//   npm install pptxgenjs --no-save
// Para atualizar os prints antes de gerar de novo, ver scripts/verify.mjs
// (precisa de `npm install playwright-core --no-save`), scripts/seed-demo.js
// e scripts/cleanup-demo.js.
const pptxgen = require("pptxgenjs");

const APP_DIR = "C:/aaApp/amatec-financ";
const SHOTS = `${APP_DIR}/scripts/shots`;
const IMG = `${APP_DIR}/renderer/img`;
const OUT = `${APP_DIR}/AmaTec Financ - Treinamento.pptx`;

const BG = "1B1830";
const CARD = "2A2748";
const CARD_BORDER = "3A3660";
const GOLD = "F7C948";
const GOLD_DARK = "D9A72E";
const GREEN = "3FAE2A";
const CYAN = "4FD0FF";
const TEXT = "F5F4FB";
const MUTED = "B6B3D6";
const ON_GOLD = "241F3D";

const FONT_HEAD = "Cambria";
const FONT_BODY = "Calibri";

const PAGE_W = 13.333;
const PAGE_H = 7.5;
const IMG_RATIO = 1583 / 954;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";

let pageNum = 0;

function shadow() {
  return { type: "outer", color: "0A0818", opacity: 0.55, blur: 12, offset: 4, angle: 90 };
}

function newSlide() {
  pageNum += 1;
  const slide = pres.addSlide();
  slide.background = { color: BG };
  if (pageNum > 2) {
    slide.addImage({ path: `${IMG}/logo-icon.png`, x: 12.35, y: 0.35, w: 0.55, h: 0.43 });
    slide.addText(`Amatec Financ · Treinamento`, {
      x: 0.6, y: 7.08, w: 6, h: 0.3, fontFace: FONT_BODY, fontSize: 9, color: MUTED, margin: 0,
    });
    slide.addText(String(pageNum), {
      x: 12.63, y: 7.08, w: 0.4, h: 0.3, fontFace: FONT_BODY, fontSize: 9, color: MUTED, align: "right", margin: 0,
    });
  }
  return slide;
}

function eyebrowTitle(slide, eyebrow, title) {
  slide.addText(eyebrow.toUpperCase(), {
    x: 0.6, y: 0.42, w: 10, h: 0.32, fontFace: FONT_BODY, fontSize: 12, bold: true,
    color: GOLD, charSpacing: 2, margin: 0,
  });
  slide.addText(title, {
    x: 0.6, y: 0.74, w: 11.8, h: 0.7, fontFace: FONT_HEAD, fontSize: 30, bold: true,
    color: TEXT, margin: 0,
  });
}

function addSteps(slide, steps, x, y, w) {
  let cy = y;
  steps.forEach((step, i) => {
    slide.addShape(pres.ShapeType.ellipse, {
      x, y: cy, w: 0.36, h: 0.36, fill: { color: GOLD }, line: { type: "none" },
    });
    slide.addText(String(i + 1), {
      x, y: cy, w: 0.36, h: 0.36, fontFace: FONT_BODY, fontSize: 14, bold: true,
      color: ON_GOLD, align: "center", valign: "middle", margin: 0,
    });
    slide.addText(step, {
      x: x + 0.52, y: cy - 0.06, w: w - 0.52, h: 0.7, fontFace: FONT_BODY, fontSize: 14.5,
      color: TEXT, valign: "middle", margin: 0, lineSpacingMultiple: 1.12,
    });
    cy += 0.92;
  });
  return cy;
}

function addCallout(slide, text, x, y, w) {
  slide.addShape(pres.ShapeType.roundRect, {
    x, y, w, h: 1.05, rectRadius: 0.1, fill: { color: CARD }, line: { color: CARD_BORDER, width: 1 },
  });
  slide.addText(text, {
    x: x + 0.28, y: y + 0.12, w: w - 0.56, h: 1.05 - 0.24, fontFace: FONT_BODY, fontSize: 12.5,
    italic: true, color: MUTED, valign: "middle", margin: 0, lineSpacingMultiple: 1.2,
  });
}

function frameShot(slide, filename, x, y, w) {
  const h = w / IMG_RATIO;
  slide.addShape(pres.ShapeType.roundRect, {
    x: x - 0.06, y: y - 0.06, w: w + 0.12, h: h + 0.12, rectRadius: 0.08,
    fill: { color: "141227" }, line: { color: CARD_BORDER, width: 1 }, shadow: shadow(),
  });
  slide.addImage({ path: `${SHOTS}/${filename}`, x, y, w, h, sizing: { type: "cover", w, h } });
  return h;
}

function contentSlide({ eyebrow, title, steps, callout, image }) {
  const slide = newSlide();
  eyebrowTitle(slide, eyebrow, title);
  const stepsBottomY = addSteps(slide, steps, 0.6, 1.85, 4.9) + 0.15;
  if (callout) addCallout(slide, callout, 0.6, Math.max(stepsBottomY, 5.55), 4.9);
  frameShot(slide, image, 5.85, 1.65, 6.9);
  return slide;
}

// 1. CAPA
{
  const slide = pres.addSlide();
  slide.background = { color: BG };
  slide.addShape(pres.ShapeType.ellipse, {
    x: 9.8, y: -2.2, w: 6, h: 6, fill: { color: "241F44" }, line: { type: "none" },
  });
  slide.addShape(pres.ShapeType.ellipse, {
    x: -2.5, y: 4.8, w: 5, h: 5, fill: { color: "201C3D" }, line: { type: "none" },
  });
  const logoW = 2.3;
  const logoH = logoW / (359 / 408);
  slide.addImage({ path: `${IMG}/logo-full-trim.png`, x: (PAGE_W - logoW) / 2, y: 1.15, w: logoW, h: logoH });
  slide.addText("Treinamento do Sistema", {
    x: 0, y: 4.55, w: PAGE_W, h: 0.7, fontFace: FONT_HEAD, fontSize: 34, bold: true,
    color: TEXT, align: "center", margin: 0,
  });
  slide.addText("Controle financeiro familiar — cadastros, lançamentos, relatórios e auditoria", {
    x: 0, y: 5.25, w: PAGE_W, h: 0.5, fontFace: FONT_BODY, fontSize: 15,
    color: MUTED, align: "center", margin: 0,
  });
  slide.addText("Amatec Informática", {
    x: 0, y: 6.85, w: PAGE_W, h: 0.35, fontFace: FONT_BODY, fontSize: 11, bold: true,
    color: GOLD, align: "center", margin: 0, charSpacing: 1,
  });
}

// 2. AGENDA
{
  const slide = newSlide();
  eyebrowTitle(slide, "Sumário", "O que vamos ver hoje");
  const itens = [
    "Visão geral do sistema",
    "Primeiros passos e login",
    "Cartões, Bancos e Custos fixos",
    "Envolvidos e Origens",
    "Lançamentos e Receitas",
    "Calendário e Relatórios",
    "Auditoria — rastreabilidade completa",
    "Manual dentro do sistema",
  ];
  const colW = 5.9;
  itens.forEach((item, i) => {
    const col = i < 4 ? 0 : 1;
    const row = i % 4;
    const x = 0.6 + col * 6.3;
    const y = 1.95 + row * 1.12;
    slide.addShape(pres.ShapeType.ellipse, {
      x, y, w: 0.5, h: 0.5, fill: { color: col === 0 ? GOLD : GREEN }, line: { type: "none" },
    });
    slide.addText(String(i + 1), {
      x, y, w: 0.5, h: 0.5, fontFace: FONT_HEAD, fontSize: 18, bold: true,
      color: ON_GOLD, align: "center", valign: "middle", margin: 0,
    });
    slide.addText(item, {
      x: x + 0.68, y, w: colW - 0.68, h: 0.5, fontFace: FONT_BODY, fontSize: 15.5,
      color: TEXT, valign: "middle", margin: 0,
    });
  });
}

// 3. VISÃO GERAL
{
  const slide = newSlide();
  eyebrowTitle(slide, "Introdução", "O que é o Amatec Financ");
  slide.addText(
    "O Amatec Financ é o sistema de controle financeiro da família — cartões, contas, "
    + "lançamentos, receitas e relatórios em um só lugar, hospedado no servidor da Amatec "
    + "e acessível a qualquer momento.",
    {
      x: 0.6, y: 1.85, w: 5.6, h: 2.4, fontFace: FONT_BODY, fontSize: 15.5, color: TEXT,
      margin: 0, lineSpacingMultiple: 1.35,
    }
  );
  const props = [
    ["Controle centralizado", "Cartões, contas, lançamentos e receitas em um só sistema"],
    ["Multiusuário com auditoria", "Cada ação fica registrada: quem fez, quando e o quê"],
    ["Sempre online", "Os dados ficam no servidor da Amatec, acessíveis de qualquer lugar"],
    ["Dashboards e relatórios", "Gráficos, filtros e exportação para Excel (CSV)"],
  ];
  let y = 1.75;
  props.forEach(([h, d], i) => {
    const color = [GOLD, CYAN, GREEN, GOLD][i % 4];
    slide.addShape(pres.ShapeType.ellipse, {
      x: 6.7, y, w: 0.42, h: 0.42, fill: { color }, line: { type: "none" },
    });
    slide.addText(String(i + 1), {
      x: 6.7, y, w: 0.42, h: 0.42, fontFace: FONT_BODY, fontSize: 15, bold: true,
      color: ON_GOLD, align: "center", valign: "middle", margin: 0,
    });
    slide.addText(h, {
      x: 7.28, y: y - 0.04, w: 5.4, h: 0.4, fontFace: FONT_BODY, fontSize: 15, bold: true,
      color: TEXT, margin: 0,
    });
    slide.addText(d, {
      x: 7.28, y: y + 0.34, w: 5.4, h: 0.6, fontFace: FONT_BODY, fontSize: 12.5,
      color: MUTED, margin: 0, lineSpacingMultiple: 1.2,
    });
    y += 1.28;
  });
}

// 4. LOGIN
contentSlide({
  eyebrow: "Primeiros passos",
  title: "Acessando o sistema",
  steps: [
    "Abra o Amatec Financ no computador",
    "Informe seu usuário e senha cadastrados",
    "Clique em Entrar",
  ],
  callout: "Esqueceu a senha? Peça a um administrador para redefinir na tela Envolvidos.",
  image: "00-login.png",
});

// 5. MENU + DASHBOARD
contentSlide({
  eyebrow: "Primeiros passos",
  title: "Menu e Dashboard",
  steps: [
    "O menu lateral dá acesso a todas as telas do sistema",
    "O item da tela atual fica destacado em dourado",
    "Filtre o Dashboard por período e por envolvido",
    "Acompanhe total pago, em aberto e saldo em contas",
  ],
  image: "01-dashboard.png",
});

// 6. CARTÕES
contentSlide({
  eyebrow: "Cadastros",
  title: "Cartões",
  steps: [
    "Cadastre cada cartão de crédito da família",
    "Informe o dia de fechamento e de vencimento",
    "As faturas de cada cartão são geradas sozinhas",
  ],
  image: "07-cartoes.png",
});

// 7. BANCOS
contentSlide({
  eyebrow: "Cadastros",
  title: "Bancos e saldo em conta",
  steps: [
    "Cadastre contas correntes, poupança e carteira (dinheiro)",
    "Informe o saldo inicial de cada conta",
    "O saldo atual é calculado sozinho a cada movimentação",
  ],
  image: "08-bancos-contas.png",
});

// 8. CUSTOS FIXOS
contentSlide({
  eyebrow: "Cadastros",
  title: "Custos fixos",
  steps: [
    "Cadastre assinaturas e contas recorrentes",
    "Marque Débito automático quando o banco desconta sozinho",
    "Sem débito automático, você confirma o pagamento manualmente",
  ],
  image: "09-bancos-custosfixos.png",
});

// 9. ENVOLVIDOS
contentSlide({
  eyebrow: "Cadastros · acesso restrito",
  title: "Envolvidos",
  steps: [
    "Somente administradores acessam esta tela",
    "Cada envolvido é também um login do sistema",
    "Marque Administrador só para quem vai gerenciar usuários",
  ],
  callout: "Esta tela fica escondida do menu para quem não é administrador.",
  image: "10-envolvidos.png",
});

// 10. ORIGENS
contentSlide({
  eyebrow: "Cadastros",
  title: "Origens",
  steps: [
    "Origem é de onde vem uma receita: cliente, contrato, salário",
    "Usada só para classificar receitas nos relatórios",
    "Diferente de Banco — não representa uma conta",
  ],
  image: "11-origens.png",
});

// 11. LANÇAMENTOS LISTA
contentSlide({
  eyebrow: "Movimentações",
  title: "Lançamentos",
  steps: [
    "Todo gasto da família aparece nesta lista",
    "Veja forma de pagamento, envolvido e parcelas",
    "Acompanhe o status de cada parcela (paga ou aberta)",
  ],
  image: "02-lancamentos.png",
});

// 12. NOVO LANÇAMENTO
contentSlide({
  eyebrow: "Movimentações",
  title: "Registrando um gasto",
  steps: [
    "Escolha quem gastou (envolvido)",
    "Cartão: informe o número de parcelas",
    "Dinheiro, Pix ou TED: escolha a conta de origem",
  ],
  callout: "Pagamentos em Dinheiro, Pix e TED já entram como pagos e debitam a conta na hora.",
  image: "03-lancamentos-form.png",
});

// 13. RECEITAS
contentSlide({
  eyebrow: "Movimentações",
  title: "Receitas",
  steps: [
    "Registre salários, pagamentos e outras entradas",
    "Fixa: se repete todo mês, com dia de recebimento",
    "Avulsa: acontece uma única vez, em data específica",
  ],
  image: "04-receitas.png",
});

// 14. CALENDÁRIO
contentSlide({
  eyebrow: "Consultas",
  title: "Calendário",
  steps: [
    "Veja o vencimento de cada fatura no mês",
    "A cor e o nome identificam o cartão",
    "Clique no cartão para marcar a fatura como paga",
  ],
  image: "05-calendario.png",
});

// 15. RELATÓRIOS
contentSlide({
  eyebrow: "Consultas",
  title: "Relatórios",
  steps: [
    "Veja o gasto de cada pessoa ou o total da família",
    "Inclui faturas já pagas e as que ainda vão vencer",
    "Exporte para CSV e abra direto no Excel",
  ],
  image: "06-relatorios.png",
});

// 16. AUDITORIA
contentSlide({
  eyebrow: "Consultas · acesso restrito",
  title: "Auditoria",
  steps: [
    "Somente administradores acessam esta tela",
    "Veja quem criou, alterou ou excluiu cada registro",
    "\u201cVer alterações\u201d mostra o valor antes e depois de cada campo",
  ],
  callout: "Rastreabilidade completa: todo dado do sistema pode ser conferido depois.",
  image: "13-auditoria-diff.png",
});

// 17. MANUAL
contentSlide({
  eyebrow: "Ajuda",
  title: "Manual dentro do sistema",
  steps: [
    "Pesquise por qualquer palavra-chave (ex: fatura, saldo)",
    "Navegue por assunto no menu do manual",
    "Disponível para todos os usuários, a qualquer momento",
  ],
  image: "14-manual.png",
});

// 18. BOAS PRÁTICAS
{
  const slide = newSlide();
  eyebrowTitle(slide, "Para fechar", "Boas práticas");
  const cards = [
    ["1", GOLD, "Troque a senha padrão", "Altere a senha do usuário admin assim que possível, em Envolvidos."],
    ["2", GREEN, "Use o débito automático com cuidado", "Marque só o que realmente é descontado sozinho pelo banco."],
    ["3", CYAN, "Confira o Dashboard toda semana", "Acompanhe o orçamento da família com filtros de período."],
    ["4", GOLD, "Consulte o Manual quando tiver dúvida", "Ícone de interrogação no menu lateral, com busca."],
  ];
  const cw = 5.85, ch = 2.15, gx = 0.3, gy = 0.3;
  cards.forEach(([n, color, h, d], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 0.6 + col * (cw + gx);
    const y = 1.85 + row * (ch + gy);
    slide.addShape(pres.ShapeType.roundRect, {
      x, y, w: cw, h: ch, rectRadius: 0.1, fill: { color: CARD }, line: { color: CARD_BORDER, width: 1 },
    });
    slide.addShape(pres.ShapeType.ellipse, {
      x: x + 0.3, y: y + 0.3, w: 0.5, h: 0.5, fill: { color }, line: { type: "none" },
    });
    slide.addText(n, {
      x: x + 0.3, y: y + 0.3, w: 0.5, h: 0.5, fontFace: FONT_HEAD, fontSize: 18, bold: true,
      color: ON_GOLD, align: "center", valign: "middle", margin: 0,
    });
    slide.addText(h, {
      x: x + 0.3, y: y + 0.95, w: cw - 0.6, h: 0.4, fontFace: FONT_BODY, fontSize: 15.5, bold: true,
      color: TEXT, margin: 0,
    });
    slide.addText(d, {
      x: x + 0.3, y: y + 1.35, w: cw - 0.6, h: 0.7, fontFace: FONT_BODY, fontSize: 12.5,
      color: MUTED, margin: 0, lineSpacingMultiple: 1.25,
    });
  });
}

// 19. ENCERRAMENTO
{
  const slide = pres.addSlide();
  slide.background = { color: BG };
  slide.addShape(pres.ShapeType.ellipse, {
    x: -2, y: -2.5, w: 6, h: 6, fill: { color: "241F44" }, line: { type: "none" },
  });
  const iconW = 1.0, iconH = iconW / (204 / 160);
  slide.addImage({ path: `${IMG}/logo-icon.png`, x: (PAGE_W - iconW) / 2, y: 1.5, w: iconW, h: iconH });
  slide.addText("Obrigado!", {
    x: 0, y: 3.0, w: PAGE_W, h: 0.8, fontFace: FONT_HEAD, fontSize: 38, bold: true,
    color: TEXT, align: "center", margin: 0,
  });
  slide.addText("Dúvidas sobre o sistema? Fale com o suporte da Amatec Informática.", {
    x: 0, y: 3.85, w: PAGE_W, h: 0.5, fontFace: FONT_BODY, fontSize: 15,
    color: MUTED, align: "center", margin: 0,
  });
  slide.addText("Amatec Financ — Controle financeiro familiar", {
    x: 0, y: 6.7, w: PAGE_W, h: 0.35, fontFace: FONT_BODY, fontSize: 11,
    color: GOLD, align: "center", margin: 0, charSpacing: 1,
  });
}

pres.writeFile({ fileName: OUT }).then(() => {
  console.log("Gerado:", OUT);
});
