"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const Pedido = require("../js/pedido.js");
const { CATEGORIAS } = require("../js/dados.js");

const CARDAPIO = [
  { id: "doces", nome: "Doces", itens: [
    { id: "acai", nome: "Açaí", descricao: "Com banana", preco: 1990 },
    { id: "pudim", nome: "Pudim", descricao: "De leite", preco: 1600 }
  ] },
  { id: "bebidas", nome: "Bebidas", itens: [
    { id: "mate", nome: "Mate", descricao: "Com limão", preco: 905 }
  ] }
];

const ids = (categorias) => categorias.flatMap((c) => c.itens.map((i) => i.id));

test("reais formata centavos em português", () => {
  assert.equal(Pedido.reais(123456).replace(/\s/g, " "), "R$ 1.234,56");
});

test("lerMesa aceita números de 1 a 200", () => {
  assert.equal(Pedido.lerMesa("?mesa=5"), 5);
  assert.equal(Pedido.lerMesa("?mesa=05"), 5);
  assert.equal(Pedido.lerMesa("?mesa=200"), 200);
});

test("lerMesa ignora valores inválidos", () => {
  for (const busca of ["", "?mesa=", "?mesa=0", "?mesa=-1", "?mesa=201", "?mesa=9999", "?mesa=abc", "?mesa=1.5", "?mesa=1e2"]) {
    assert.equal(Pedido.lerMesa(busca), null, busca);
  }
});

test("buscar ignora acentos, maiúsculas e espaços nas pontas", () => {
  assert.deepEqual(ids(Pedido.buscar(CARDAPIO, "  ACAI ")), ["acai"]);
});

test("buscar olha nome, descrição e categoria", () => {
  assert.deepEqual(ids(Pedido.buscar(CARDAPIO, "limao")), ["mate"]);
  assert.deepEqual(ids(Pedido.buscar(CARDAPIO, "doces")), ["acai", "pudim"]);
});

test("buscar aceita palavras em qualquer ordem", () => {
  assert.deepEqual(ids(Pedido.buscar(CARDAPIO, "leite pudim")), ["pudim"]);
});

test("buscar vazio devolve tudo, e sem resultado devolve lista vazia", () => {
  assert.deepEqual(ids(Pedido.buscar(CARDAPIO, " ")), ["acai", "pudim", "mate"]);
  assert.deepEqual(Pedido.buscar(CARDAPIO, "sushi"), []);
});

test("mudar soma, remove ao chegar a zero e respeita o limite", () => {
  assert.deepEqual(Pedido.mudar({}, "mate", 1), { mate: 1 });
  assert.deepEqual(Pedido.mudar({ mate: 1, pudim: 2 }, "mate", -1), { pudim: 2 });
  assert.deepEqual(Pedido.mudar({}, "mate", -1), {});
  assert.deepEqual(Pedido.mudar({ mate: Pedido.MAXIMO }, "mate", 1), { mate: Pedido.MAXIMO });
});

test("mudar não altera o pedido recebido", () => {
  const original = { mate: 1 };
  Pedido.mudar(original, "mate", 1);
  assert.deepEqual(original, { mate: 1 });
});

test("linhas, total e quantidade fecham entre si", () => {
  const pedido = { mate: 3, acai: 2 };
  const linhas = Pedido.linhas(pedido, CARDAPIO);
  assert.deepEqual(linhas.map((l) => [l.item.id, l.quantidade, l.subtotal]), [["acai", 2, 3980], ["mate", 3, 2715]]);
  assert.equal(Pedido.total(pedido, CARDAPIO), 6695);
  assert.equal(Pedido.quantidade(pedido), 5);
});

test("restaurar mantém só itens e quantidades válidos", () => {
  const salvo = JSON.stringify({ mate: 2, sumiu: 1, pudim: -3, acai: 1.5 });
  assert.deepEqual(Pedido.restaurar(salvo, CARDAPIO), { mate: 2 });
  assert.deepEqual(Pedido.restaurar(JSON.stringify({ mate: 5000 }), CARDAPIO), {});
});

test("restaurar sobrevive a texto corrompido", () => {
  for (const texto of [null, "", "{", "null", "[1]", "7"]) {
    assert.deepEqual(Pedido.restaurar(texto, CARDAPIO), {}, String(texto));
  }
});

test("enderecoDaMesa preserva o endereço e troca a mesa", () => {
  assert.equal(Pedido.enderecoDaMesa("https://exemplo.com/cardapio/", 3), "https://exemplo.com/cardapio/?mesa=3");
  assert.equal(Pedido.enderecoDaMesa("https://exemplo.com/?a=1&mesa=9#topo", 3), "https://exemplo.com/?a=1&mesa=3");
});

test("enderecoDaMesa recusa o que não é http ou https", () => {
  for (const base of ["", "exemplo.com", "file:///C:/cardapio/index.html", "javascript:alert(1)"]) {
    assert.equal(Pedido.enderecoDaMesa(base, 1), null, base);
  }
});

test("o cardápio publicado tem ids únicos e preços em centavos inteiros", () => {
  const itens = CATEGORIAS.flatMap((c) => c.itens);
  const todos = [...itens, ...CATEGORIAS].map((x) => x.id);
  assert.equal(new Set(todos).size, todos.length);
  for (const item of itens) {
    assert.ok(Number.isInteger(item.preco) && item.preco > 0, item.id);
    assert.ok(item.nome && item.descricao, item.id);
  }
});
