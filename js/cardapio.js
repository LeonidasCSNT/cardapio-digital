// Tela do cardápio. As regras ficam em pedido.js e o conteúdo em dados.js.

(() => {
  "use strict";

  const $ = (seletor) => document.querySelector(seletor);

  function criar(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  const mesa = Pedido.lerMesa(location.search);
  const chave = `pedido-mesa-${mesa ?? "sem-numero"}`;
  const janela = $("#pedido");

  // O navegador pode bloquear o armazenamento; o pedido segue só na memória.
  function lerSalvo() {
    try { return sessionStorage.getItem(chave); } catch { return null; }
  }
  function salvar() {
    try { sessionStorage.setItem(chave, JSON.stringify(pedido)); } catch { /* segue sem salvar */ }
  }

  let pedido = Pedido.restaurar(lerSalvo(), CATEGORIAS);
  const controles = new Map(); // id do item: função que atualiza o controle na lista

  function mudar(item, delta) {
    pedido = Pedido.mudar(pedido, item.id, delta);
    salvar();
    atualizar();
    const n = pedido[item.id] || 0;
    $("#aviso-leitor").textContent = n ? `${item.nome}: ${n} no pedido` : `${item.nome} saiu do pedido`;
  }

  function criarContador(item) {
    const contador = criar("div", "contador");
    const menos = criar("button", "", "−");
    const numero = criar("output");
    const mais = criar("button", "", "+");
    menos.type = mais.type = "button";
    menos.dataset.foco = `menos-${item.id}`;
    mais.dataset.foco = `mais-${item.id}`;
    menos.setAttribute("aria-label", `Tirar um: ${item.nome}`);
    mais.setAttribute("aria-label", `Adicionar mais um: ${item.nome}`);
    menos.addEventListener("click", () => mudar(item, -1));
    mais.addEventListener("click", () => mudar(item, 1));
    contador.append(menos, numero, mais);

    const mostrar = (n) => {
      numero.textContent = n;
      mais.disabled = n >= Pedido.MAXIMO;
      if (mais.disabled && document.activeElement === mais) menos.focus();
    };
    return { contador, menos, mais, mostrar };
  }

  /* ---------- Lista do cardápio ---------- */

  function criarItem(item) {
    const li = criar("li", "item");
    li.dataset.item = item.id;

    const texto = criar("div");
    texto.append(
      criar("h3", "", item.nome),
      criar("p", "item-descricao", item.descricao),
      criar("p", "preco", Pedido.reais(item.preco))
    );

    const controle = criar("div", "controle");
    const adicionar = criar("button", "adicionar", "Adicionar");
    adicionar.type = "button";
    adicionar.setAttribute("aria-label", `Adicionar ${item.nome}`);
    const { contador, mais, mostrar } = criarContador(item);
    adicionar.addEventListener("click", () => {
      mudar(item, 1);
      mais.focus();
    });
    controle.append(adicionar, contador);
    li.append(texto, controle);

    controles.set(item.id, () => {
      const n = pedido[item.id] || 0;
      const tinhaFoco = contador.contains(document.activeElement);
      adicionar.hidden = n > 0;
      contador.hidden = n === 0;
      mostrar(n);
      if (n === 0 && tinhaFoco) adicionar.focus();
    });
    return li;
  }

  for (const categoria of CATEGORIAS) {
    const secao = criar("section", "categoria");
    secao.id = categoria.id;
    const titulo = criar("h2", "", categoria.nome);
    titulo.id = `titulo-${categoria.id}`;
    secao.setAttribute("aria-labelledby", titulo.id);
    const ul = criar("ul");
    ul.append(...categoria.itens.map(criarItem));
    secao.append(titulo, ul);
    $("#lista").append(secao);

    const li = criar("li");
    const link = criar("a", "", categoria.nome);
    link.href = `#${categoria.id}`;
    link.addEventListener("click", limparBusca); // a categoria pode estar escondida pela busca
    li.append(link);
    $("#categorias").append(li);
  }

  /* ---------- Busca ---------- */

  function aplicarBusca() {
    const achados = Pedido.buscar(CATEGORIAS, $("#busca").value);
    const categorias = new Set(achados.map((c) => c.id));
    const itens = new Set(achados.flatMap((c) => c.itens.map((i) => i.id)));
    for (const secao of document.querySelectorAll(".categoria")) secao.hidden = !categorias.has(secao.id);
    for (const li of document.querySelectorAll(".item")) li.hidden = !itens.has(li.dataset.item);
    $("#sem-resultado").hidden = achados.length > 0;
  }

  function limparBusca() {
    $("#busca").value = "";
    aplicarBusca();
  }

  $("#busca").addEventListener("input", () => {
    aplicarBusca();
    const n = document.querySelectorAll(".item:not([hidden])").length;
    $("#aviso-leitor").textContent = n === 1 ? "1 item encontrado" : `${n} itens encontrados`;
    // Quem busca no meio da página precisa ver o começo dos resultados.
    const topo = $("#cardapio").getBoundingClientRect().top - $(".faixa").offsetHeight;
    if (topo < 0) window.scrollBy({ top: topo, behavior: "instant" });
  });
  $("#limpar-busca").addEventListener("click", () => {
    limparBusca();
    $("#busca").focus();
  });

  /* ---------- Janela do pedido ---------- */

  function criarLinha({ item, quantidade, subtotal }) {
    const li = criar("li");
    if (janela.classList.contains("garcom")) {
      li.append(criar("span", "linha-quantidade", quantidade), criar("span", "linha-nome", item.nome));
      return li;
    }
    const texto = criar("div");
    texto.append(criar("p", "linha-nome", item.nome), criar("p", "linha-valor", Pedido.reais(subtotal)));
    const { contador, mostrar } = criarContador(item);
    mostrar(quantidade);
    li.append(texto, contador);
    return li;
  }

  function desenharPedido() {
    const foco = janela.contains(document.activeElement) ? document.activeElement.dataset.foco : undefined;
    $("#linhas").replaceChildren(...Pedido.linhas(pedido, CATEGORIAS).map(criarLinha));
    if (!foco) return;
    // As linhas foram refeitas: devolve o foco ao mesmo botão, ou ao título se ele sumiu.
    const botao = $("#linhas").querySelector(`[data-foco="${foco}"]:not(:disabled)`);
    (botao || $("#linhas").querySelector(`[data-foco="${foco.replace("mais-", "menos-")}"]`) || $("#pedido-titulo")).focus();
  }

  function modoGarcom(ligado) {
    janela.classList.toggle("garcom", ligado);
    $("#pedido-titulo").textContent = ligado ? "Pedido para o garçom" : "Seu pedido";
    $("#pedido-mesa").textContent = mesa ? `Mesa ${mesa}` : ligado ? "Mesa sem número" : "";
    $("#acoes-editar").hidden = ligado;
    $("#acoes-garcom").hidden = !ligado;
    desenharPedido();
    if (janela.open) $("#pedido-titulo").focus();
    janela.scrollTop = 0;
  }

  function atualizar() {
    for (const atualizarControle of controles.values()) atualizarControle();
    const n = Pedido.quantidade(pedido);
    const total = Pedido.reais(Pedido.total(pedido, CATEGORIAS));
    $("#barra").hidden = n === 0;
    document.body.classList.toggle("com-barra", n > 0);
    $("#barra-resumo").textContent = `${n} ${n === 1 ? "item" : "itens"}, ${total}`;
    $("#total").textContent = total;
    if (janela.open) {
      if (n === 0) janela.close();
      else desenharPedido();
    }
  }

  $("#abrir-pedido").addEventListener("click", () => {
    modoGarcom(false);
    janela.showModal();
    $("#pedido-titulo").focus();
  });
  $("#fechar-pedido").addEventListener("click", () => janela.close());
  janela.addEventListener("click", (evento) => {
    if (evento.target !== janela) return; // clique no conteúdo
    const { left, right, top, bottom } = janela.getBoundingClientRect();
    const dentro = evento.clientX >= left && evento.clientX <= right && evento.clientY >= top && evento.clientY <= bottom;
    if (!dentro) janela.close();
  });
  janela.addEventListener("close", () => {
    if ($("#barra").hidden) $("#cardapio").focus({ preventScroll: true });
  });
  $("#mostrar").addEventListener("click", () => modoGarcom(true));
  $("#voltar").addEventListener("click", () => modoGarcom(false));
  $("#anotado").addEventListener("click", () => {
    pedido = {};
    salvar();
    atualizar();
    $("#aviso-leitor").textContent = "Pedido limpo";
  });

  /* ---------- Início ---------- */

  if (mesa) {
    $("#mesa").textContent = `Mesa ${mesa}`;
    $("#mesa").hidden = false;
    document.title = `Mesa ${mesa}, ${RESTAURANTE.nome}`;
  }
  aplicarBusca(); // o navegador pode devolver um texto antigo ao campo de busca
  atualizar();
})();
