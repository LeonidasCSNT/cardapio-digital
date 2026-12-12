// Regras do pedido, sem nada de tela.
// Um pedido é um objeto { idDoItem: quantidade }.

const Pedido = (() => {
  "use strict";

  const MAXIMO = 20; // unidades do mesmo item
  const MAIOR_MESA = 200;

  const quantidadeValida = (n) => Number.isInteger(n) && n >= 1 && n <= MAXIMO;

  const reais = (centavos) =>
    (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  // "Açaí" e "acai" passam a ser iguais.
  const simplificar = (texto) =>
    texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

  function lerMesa(busca) {
    const valor = new URLSearchParams(busca).get("mesa") || "";
    if (!/^\d{1,3}$/.test(valor)) return null;
    const mesa = Number(valor);
    return mesa >= 1 && mesa <= MAIOR_MESA ? mesa : null;
  }

  function buscar(categorias, termo) {
    const palavras = simplificar(termo).split(/\s+/).filter(Boolean);
    return categorias
      .map((categoria) => ({
        ...categoria,
        itens: categoria.itens.filter((item) => {
          const texto = simplificar(`${item.nome} ${item.descricao} ${categoria.nome}`);
          return palavras.every((palavra) => texto.includes(palavra));
        })
      }))
      .filter((categoria) => categoria.itens.length);
  }

  function mudar(pedido, id, delta) {
    const { [id]: atual = 0, ...resto } = pedido;
    const nova = Math.min(MAXIMO, atual + delta);
    return nova > 0 ? { ...resto, [id]: nova } : resto;
  }

  // Na ordem do cardápio, não na ordem em que a pessoa escolheu.
  const linhas = (pedido, categorias) =>
    categorias
      .flatMap((categoria) => categoria.itens)
      .filter((item) => pedido[item.id])
      .map((item) => ({ item, quantidade: pedido[item.id], subtotal: item.preco * pedido[item.id] }));

  const total = (pedido, categorias) =>
    linhas(pedido, categorias).reduce((soma, linha) => soma + linha.subtotal, 0);

  const quantidade = (pedido) => Object.values(pedido).reduce((soma, n) => soma + n, 0);

  // O texto salvo pode estar corrompido ou citar itens que saíram do cardápio.
  function restaurar(texto, categorias) {
    let salvo;
    try {
      salvo = JSON.parse(texto);
    } catch {
      return {};
    }
    if (!salvo || typeof salvo !== "object") return {};
    const pedido = {};
    for (const { id } of categorias.flatMap((categoria) => categoria.itens)) {
      if (quantidadeValida(salvo[id])) pedido[id] = salvo[id];
    }
    return pedido;
  }

  function enderecoDaMesa(base, mesa) {
    let url;
    try {
      url = new URL(base);
    } catch {
      return null;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    url.searchParams.set("mesa", mesa);
    return url.href;
  }

  return { MAXIMO, reais, lerMesa, buscar, mudar, linhas, total, quantidade, restaurar, enderecoDaMesa };
})();

if (typeof module !== "undefined") module.exports = Pedido;
