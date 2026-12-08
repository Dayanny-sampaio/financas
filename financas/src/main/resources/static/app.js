// ---------- Utilidades ----------
const CATEGORIAS = ["Alimentação", "Transporte", "Moradia", "Saúde", "Educação", "Lazer", "Compras", "Assinaturas", "Outros"];
const $ = (id) => document.getElementById(id);
const moeda = (v) => (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d) => new Date(d + "T00:00:00").toLocaleDateString("pt-BR");
const doisDig = (n) => String(n).padStart(2, "0");
const mesDe = (d) => d.getFullYear() + "-" + doisDig(d.getMonth() + 1);
const hojeISO = () => { const h = new Date(); return mesDe(h) + "-" + doisDig(h.getDate()); };
const numero = (v) => {
  let s = String(v).replace(/[^\d,.-]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  return Number(s);
};
const enviar = (url, metodo, corpo) =>
  fetch(url, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });

const campos = ["nome", "renda", "saldoDinheiro", "saldoPix"];
let todas = [], listaMetas = [], listaContas = [], planos = [], cfg = {};

function planoDe(mes) {
  const lista = planos.filter((p) => p.mes <= mes).sort((a, b) => b.mes.localeCompare(a.mes));
  return lista[0] || { orcamento: 0, economia: 0 };
}
const ativa = (x) => x.parcelasRestantes == null || x.parcelasRestantes > 0;

// ---------- Preparar a tela ----------
const opcoes = CATEGORIAS.map((c) => `<option>${c}</option>`).join("");
$("categoria").innerHTML = opcoes;
$("categoriaConta").innerHTML = opcoes;
$("filtroCategoria").innerHTML = '<option value="">Todas as categorias</option>' + opcoes;
$("data").value = hojeISO();

document.querySelectorAll(".menu button").forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll(".pagina").forEach((p) => (p.hidden = p.id !== b.dataset.pagina));
    document.querySelectorAll(".menu button").forEach((x) => x.classList.toggle("ativo", x === b));
  };
});
["filtroMes", "filtroCategoria", "filtroTipo"].forEach((id) => $(id).addEventListener("change", renderTransacoes));

// ---------- Cálculos ----------
function saldos() {
  const r = { DINHEIRO: Number(cfg.saldoDinheiro) || 0, PIX: Number(cfg.saldoPix) || 0 };
  todas.forEach((t) => {
    const f = t.forma === "DINHEIRO" ? "DINHEIRO" : "PIX";
    if (t.tipo === "RECEITA" && t.status === "RECEBIDO") r[f] += t.valor;
    if (t.tipo === "DESPESA" && t.status === "PAGO") r[f] -= t.valor;
  });
  return r;
}

function calcularMes() {
  const hoje = new Date();
  const mes = mesDe(hoje);
  const doMes = todas.filter((t) => t.data.slice(0, 7) === mes);
  const soma = (lista, tipo, status) =>
    lista.filter((t) => t.tipo === tipo && t.status === status).reduce((s, t) => s + t.valor, 0);

  const receitas = soma(doMes, "RECEITA", "RECEBIDO");
  const gastos = soma(doMes, "DESPESA", "PAGO");
  const contasPendentes = listaContas.filter((x) => ativa(x) && x.mesPago !== mes).reduce((s, x) => s + x.valor, 0);
  const pendentes = soma(doMes, "DESPESA", "PENDENTE") + contasPendentes;
  const guardado = listaMetas.reduce((s, m) => s + m.valorGuardado, 0);
  const s = saldos();
  const saldo = s.DINHEIRO + s.PIX;

  const plano = planoDe(mes);
  const orcamento = Number(plano.orcamento) || 0;
  const economia = Number(plano.economia) || 0;

  const ant = mesDe(new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1));
  const planoAnt = planoDe(ant);
  const orcAnt = Number(planoAnt.orcamento) || 0;
  const gastosAnt = soma(todas.filter((t) => t.data.slice(0, 7) === ant), "DESPESA", "PAGO");
  const sobra = orcAnt ? Math.max(0, orcAnt - (Number(planoAnt.economia) || 0) - gastosAnt) : 0;

  const diasNoMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
  const diasRestantes = diasNoMes - hoje.getDate() + 1;
  const disponivel = orcamento ? orcamento + sobra - economia - gastos - pendentes : null;

  return { hoje, mes, receitas, gastos, pendentes, guardado, saldo, orcamento, economia, sobra, diasNoMes, diasRestantes, disponivel };
}

// ---------- Visão geral ----------
function renderDashboard() {
  const m = calcularMes();
  $("saudacao").textContent = cfg.nome ? "Olá, " + cfg.nome : "Visão geral";

  let saude;
  if (m.disponivel === null) {
    saude = `<div class="saude neutro"><b>Saúde financeira do mês</b>Defina seu orçamento em Configurações para ver a análise.</div>`;
  } else {
    const esperado = (m.orcamento + m.sobra - m.economia) * (m.hoje.getDate() / m.diasNoMes);
    let classe = "ok", titulo = "Dentro do planejado";
    let msg = "Você está dentro do seu orçamento e pode manter seu planejamento atual.";
    if (m.disponivel < 0) {
      classe = "acima"; titulo = "Acima do orçamento";
      msg = "Você ultrapassou o orçamento do mês. Evite novos gastos e revise as contas pendentes.";
    } else if (m.gastos > esperado) {
      classe = "atencao"; titulo = "Atenção aos gastos";
      msg = "Seus gastos estão acima do ritmo esperado para este dia do mês. Vale desacelerar.";
    }
    saude = `<div class="saude ${classe}"><b>${titulo}</b>${msg}</div>`;
  }
  $("saude").innerHTML = saude;

  const cartao = (rotulo, valor) => `<div class="card"><div class="rotulo">${rotulo}</div><div class="valor">${valor}</div></div>`;
  let cartoes =
    cartao("Saldo atual", moeda(m.saldo)) +
    cartao("Receitas do mês", moeda(m.receitas)) +
    cartao("Despesas do mês", moeda(m.gastos)) +
    cartao("Contas a pagar", moeda(m.pendentes)) +
    cartao("Guardado nas metas", moeda(m.guardado));
  if (m.disponivel !== null) {
    if (m.sobra > 0) cartoes += cartao("Sobra do mês anterior", moeda(m.sobra));
    cartoes += cartao("Disponível para gastar", moeda(m.disponivel));
    cartoes += cartao(`Por dia (${m.diasRestantes} dias)`, moeda(Math.max(m.disponivel, 0) / m.diasRestantes));
  }
  $("cartoes").innerHTML = cartoes;

  const sd = saldos();
  $("carteiras").innerHTML = cartao("Em dinheiro", moeda(sd.DINHEIRO)) + cartao("No Pix (conta)", moeda(sd.PIX));

  $("progressoMetas").innerHTML = listaMetas.length
    ? listaMetas.map((g) => {
        const pct = g.valorTotal ? Math.min(100, (g.valorGuardado / g.valorTotal) * 100) : 0;
        return `<div class="barra"><span>${g.nome}</span><div class="trilho"><div class="b-verde" style="width:${pct}%"></div></div><b>${pct.toFixed(0)}%</b></div>`;
      }).join("")
    : "<p class='suave'>Nenhuma meta cadastrada ainda.</p>";

  const pend = listaContas.filter((x) => ativa(x) && x.mesPago !== m.mes).sort((a, b) => a.diaVencimento - b.diaVencimento);
  $("proximas").innerHTML = pend.length
    ? pend.map((x) => {
        const d = x.diaVencimento - m.hoje.getDate();
        const txt = d < 0 ? `Atrasada há ${-d} dia(s)` : d === 0 ? "Vence hoje" : `Vence em ${d} dia(s)`;
        return `<div class="linha"><div><b>${x.nome}</b><small class="${d <= 5 ? "alerta" : ""}">${txt}</small></div><div>${moeda(x.valor)}</div></div>`;
      }).join("")
    : "<p class='suave'>Nenhuma conta pendente neste mês.</p>";
}

// ---------- Transações ----------
function renderTransacoes() {
  const fm = $("filtroMes").value, fc = $("filtroCategoria").value, ft = $("filtroTipo").value;
  const lista = todas
    .filter((t) => (!fm || t.data.slice(0, 7) === fm) && (!fc || t.categoria === fc) && (!ft || t.tipo === ft))
    .sort((a, b) => b.data.localeCompare(a.data));
  $("lista").innerHTML = lista.length
    ? lista.map((t) => `<div class="linha">
        <div><b>${t.descricao}</b><small>${t.categoria} • ${dataBR(t.data)} • ${String(t.status).toLowerCase()} • ${t.forma === "DINHEIRO" ? "dinheiro" : "pix"}</small></div>
        <div class="dir">
          <span class="${t.tipo === "RECEITA" ? "verde" : ""}">${t.tipo === "RECEITA" ? "+" : "−"} ${moeda(t.valor)}</span>
          <button onclick="editar(${t.id})">Editar</button>
          <button onclick="excluir(${t.id})">Excluir</button>
        </div></div>`).join("")
    : "<p class='suave'>Nenhuma transação encontrada.</p>";
}

function editar(id) {
  const t = todas.find((x) => x.id === id);
  const descricao = prompt("Descrição:", t.descricao);
  if (descricao === null) return;
  const valor = numero(prompt("Valor:", t.valor));
  if (!(valor > 0)) { alert("Valor inválido."); return; }
  enviar("/transacoes/" + id, "PUT", { ...t, descricao, valor }).then(carregarTudo);
}

function excluir(id) {
  if (!confirm("Excluir esta transação?")) return;
  enviar("/transacoes/" + id, "DELETE").then(carregarTudo);
}

$("formulario").addEventListener("submit", (e) => {
  e.preventDefault();
  const valor = numero($("valor").value);
  if (!(valor > 0)) { alert("Informe um valor válido."); return; }
  enviar("/transacoes", "POST", {
    descricao: $("descricao").value,
    valor,
    categoria: $("categoria").value,
    data: $("data").value,
    tipo: $("tipo").value,
    status: $("status").value,
    forma: $("forma").value,
  }).then(() => { e.target.reset(); $("data").value = hojeISO(); carregarTudo(); });
});

// ---------- Metas ----------
const ordemPrioridade = { ALTA: 0, MEDIA: 1, BAIXA: 2 };
const mesesAte = (iso) => {
  const p = new Date(iso + "T00:00:00"), h = new Date();
  return (p.getFullYear() - h.getFullYear()) * 12 + (p.getMonth() - h.getMonth());
};

$("formMeta").addEventListener("submit", (e) => {
  e.preventDefault();
  const total = numero($("metaTotal").value);
  if (!(total > 0)) { alert("Informe o valor total da meta."); return; }
  enviar("/metas", "POST", {
    nome: $("metaNome").value,
    valorTotal: total,
    valorGuardado: numero($("metaGuardado").value) || 0,
    prazo: $("metaPrazo").value || null,
    prioridade: $("metaPrioridade").value,
    modalidade: $("metaModalidade").value,
  }).then(() => { e.target.reset(); carregarTudo(); });
});

function guardar(id) {
  const m = listaMetas.find((x) => x.id === id);
  const v = numero(prompt("Quanto guardou agora (R$)?"));
  if (!(v > 0)) return;
  enviar("/metas/" + id, "PUT", { ...m, valorGuardado: m.valorGuardado + v }).then(carregarTudo);
}

function excluirMeta(id) {
  if (!confirm("Excluir esta meta?")) return;
  enviar("/metas/" + id, "DELETE").then(carregarTudo);
}

function renderMetas() {
  const folga = calcularMes().disponivel;
  const perc = { URGENTE: 0.7, EQUILIBRADO: 0.4, TRANQUILO: 0.2 };
  const ativas = listaMetas.filter((x) => x.valorTotal - x.valorGuardado > 0).length;
  const lista = [...listaMetas].sort((a, b) => (ordemPrioridade[a.prioridade] ?? 1) - (ordemPrioridade[b.prioridade] ?? 1));

  $("listaMetas").innerHTML = lista.length
    ? lista.map((m) => {
        const restante = m.valorTotal - m.valorGuardado;
        const pct = m.valorTotal ? Math.min(100, (m.valorGuardado / m.valorTotal) * 100) : 0;
        let info;
        if (!m.valorTotal) info = "<span class='alerta'>Meta sem valor total. Exclua e cadastre de novo.</span>";
        else if (restante <= 0) info = "Meta concluída!";
        else if (folga === null) info = "Defina seu orçamento em Configurações para calcular quanto guardar.";
        else if (folga <= 0) info = "<span class='alerta'>Sem folga no orçamento este mês. Reduza gastos ou aumente o prazo.</span>";
        else {
          const parte = folga / ativas;
          const sugerido = parte * perc[m.modalidade || "EQUILIBRADO"];
          let mensal = sugerido, aviso = "";
          if (m.prazo) {
            const necessario = restante / Math.max(1, mesesAte(m.prazo));
            if (necessario > parte) {
              const dSug = new Date();
              dSug.setMonth(dSug.getMonth() + Math.ceil(restante / sugerido));
              aviso = `<br><span class="alerta">Para cumprir o prazo seriam ${moeda(necessario)}/mês, acima da sua folga. Sugestão: ampliar o prazo para ${dSug.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}.</span>`;
            } else if (necessario > sugerido) {
              mensal = necessario;
              aviso = "<br>Valor ajustado para cumprir o prazo.";
            }
          }
          const meses = Math.ceil(restante / mensal);
          const prev = new Date();
          prev.setMonth(prev.getMonth() + meses);
          info = `Guardar por mês: <b>${moeda(mensal)}</b> • por semana: <b>${moeda(mensal / 4)}</b><br>
            Previsão: ${prev.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })} (${meses} meses)${aviso}`;
        }
        const rotuloPrazo = m.prazo ? ` • prazo ${dataBR(m.prazo)}` : "";
        return `<div class="card">
          <div class="linha"><div><b>${m.nome}</b>
            <small>prioridade ${(m.prioridade || "MEDIA").toLowerCase()} • ${(m.modalidade || "EQUILIBRADO").toLowerCase()}${rotuloPrazo}</small></div>
          <div class="dir"><button onclick="guardar(${m.id})">Guardar valor</button><button onclick="excluirMeta(${m.id})">Excluir</button></div></div>
          <div class="barra" style="grid-template-columns:1fr 50px"><div class="trilho"><div class="b-verde" style="width:${pct}%"></div></div><b>${pct.toFixed(0)}%</b></div>
          <p class="suave">${moeda(m.valorGuardado)} de ${moeda(m.valorTotal)} • falta ${moeda(Math.max(restante, 0))}</p>
          <p>${info}</p></div>`;
      }).join("")
    : "<p class='suave'>Nenhuma meta cadastrada ainda.</p>";
}

// ---------- Contas fixas ----------
$("formConta").addEventListener("submit", (e) => {
  e.preventDefault();
  const valor = numero($("valorConta").value);
  if (!(valor > 0)) { alert("Informe um valor válido."); return; }
  enviar("/contas", "POST", {
    nome: $("nomeConta").value,
    valor,
    diaVencimento: Number($("diaConta").value),
    categoria: $("categoriaConta").value,
    parcelasRestantes: $("parcelasConta").value ? Number($("parcelasConta").value) : null,
  }).then(() => { e.target.reset(); carregarTudo(); });
});

async function pagarConta(id) {
  const c = listaContas.find((x) => x.id === id);
  const mes = mesDe(new Date());
  const forma = confirm("Pagou pelo Pix?\nOK = Pix | Cancelar = Dinheiro") ? "PIX" : "DINHEIRO";
  await enviar("/transacoes", "POST", {
    descricao: c.nome, valor: c.valor, categoria: c.categoria,
    data: hojeISO(), tipo: "DESPESA", status: "PAGO", forma,
  });
  await enviar("/contas/" + id, "PUT", {
    ...c,
    mesPago: mes,
    parcelasRestantes: c.parcelasRestantes == null ? null : c.parcelasRestantes - 1,
  });
  carregarTudo();
}

function excluirConta(id) {
  if (!confirm("Excluir esta conta?")) return;
  enviar("/contas/" + id, "DELETE").then(carregarTudo);
}

function renderContas() {
  const mes = mesDe(new Date());
  const ordenadas = [...listaContas].sort((a, b) => a.diaVencimento - b.diaVencimento);
  $("listaContas").innerHTML = ordenadas.length
    ? ordenadas.map((x) => {
        const paga = x.mesPago === mes;
        const quitada = x.parcelasRestantes != null && x.parcelasRestantes <= 0;
        const parcelas = x.parcelasRestantes == null ? "todo mês" : quitada ? "quitada" : `faltam ${x.parcelasRestantes} parcela(s)`;
        const situacao = quitada ? "" : paga ? " • paga neste mês" : " • pendente";
        return `<div class="linha">
          <div><b>${x.nome}</b><small>${x.categoria} • dia ${x.diaVencimento} • ${parcelas}${situacao}</small></div>
          <div class="dir"><span>${moeda(x.valor)}</span>
          ${paga || quitada ? "" : `<button class="primario" onclick="pagarConta(${x.id})">Pagar</button>`}
          <button onclick="excluirConta(${x.id})">Excluir</button></div></div>`;
      }).join("")
    : "<p class='suave'>Nenhuma conta fixa cadastrada.</p>";
}

// ---------- Relatórios ----------
function barras(itens) {
  const max = Math.max(...itens.map((i) => i.valor), 1);
  return itens.map((i) =>
    `<div class="barra"><span>${i.nome}</span>
     <div class="trilho"><div class="${i.classe || "b-verde"}" style="width:${(i.valor / max) * 100}%"></div></div>
     <b>${moeda(i.valor)}</b></div>`).join("");
}

function renderRelatorios() {
  const m = calcularMes();
  const pagas = todas.filter((t) => t.tipo === "DESPESA" && t.status === "PAGO");
  const recebidas = todas.filter((t) => t.tipo === "RECEITA" && t.status === "RECEBIDO");
  const total = (lista, chave) => lista.filter((t) => t.data.slice(0, 7) === chave).reduce((s, t) => s + t.valor, 0);

  const porCat = {};
  pagas.filter((t) => t.data.slice(0, 7) === m.mes).forEach((t) => (porCat[t.categoria] = (porCat[t.categoria] || 0) + t.valor));
  const cats = Object.entries(porCat).map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor);

  const meses = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(m.hoje.getFullYear(), m.hoje.getMonth() - i, 1);
    const chave = mesDe(d);
    const rotulo = d.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" });
    meses.push({ nome: rotulo + " • receitas", valor: total(recebidas, chave), classe: "b-verde" });
    meses.push({ nome: rotulo + " • despesas", valor: total(pagas, chave), classe: "b-grafite" });
  }

  $("conteudoRelatorios").innerHTML = `
    <div class="card"><h2>Despesas por categoria (mês atual)</h2>
      ${cats.length ? barras(cats) + `<p class="suave">Categoria em que mais gastou: <b>${cats[0].nome}</b></p>` : "<p class='suave'>Sem despesas pagas neste mês.</p>"}
    </div>
    <div class="card"><h2>Receitas x despesas (últimos 6 meses)</h2>${barras(meses)}</div>
    <div class="card"><h2>Orçamento planejado x realizado</h2>
      ${m.orcamento ? barras([{ nome: "Planejado", valor: m.orcamento, classe: "b-grafite" }, { nome: "Realizado", valor: m.gastos, classe: "b-verde" }])
        : "<p class='suave'>Defina o orçamento em Configurações.</p>"}
    </div>
    <div class="card"><h2>Total economizado</h2><div class="valor">${moeda(m.guardado)}</div><p class="suave">Soma do que está guardado nas metas.</p></div>`;
}

// ---------- Configurações ----------
$("formConfig").addEventListener("submit", async (e) => {
  e.preventDefault();
  const novo = {};
  campos.forEach((k) => (novo[k] = $("cfg_" + k).value));
  const mes = mesDe(new Date());
  const plano = { mes, orcamento: numero($("cfg_orcamento").value) || 0, economia: numero($("cfg_economia").value) || 0 };
  const r1 = await enviar("/config", "PUT", novo);
  const r2 = await enviar("/plano/" + mes, "PUT", plano);
  if (!r1.ok || !r2.ok) { alert("Erro ao salvar (config: " + r1.status + ", plano: " + r2.status + ")"); return; }
  console.log("Config salva no servidor:", await r1.json());
  await carregarTudo();
  alert("Configurações salvas!");
});

// ---------- Carregar tudo ----------
function renderTudo() {
  [renderDashboard, renderTransacoes, renderMetas, renderContas, renderRelatorios].forEach((f) => {
    try { f(); } catch (e) { console.error("Erro em " + f.name, e); }
  });
}

async function buscar(url, padrao) {
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error("status " + r.status);
    return await r.json();
  } catch (e) {
    console.error("Falha ao buscar " + url, e);
    return padrao;
  }
}

async function carregarTudo() {
  const [t, m, c, cf, p] = await Promise.all([
    buscar("/transacoes", []), buscar("/metas", []), buscar("/contas", []),
    buscar("/config", {}), buscar("/plano", []),
  ]);
  todas = t.filter((x) => x.valor != null && x.data);
  listaMetas = m.map((x) => ({ ...x, valorTotal: x.valorTotal ?? 0, valorGuardado: x.valorGuardado ?? 0 }));
  listaContas = c.filter((x) => x.valor != null);
  cfg = cf;
  planos = p;
  campos.forEach((k) => ($("cfg_" + k).value = cfg[k] || ""));
  const pl = planoDe(mesDe(new Date()));
  $("cfg_orcamento").value = pl.orcamento || "";
  $("cfg_economia").value = pl.economia || "";
  renderTudo();
}

carregarTudo();