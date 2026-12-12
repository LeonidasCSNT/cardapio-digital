"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const QRCode = require("../js/qrcode.js");

const LOCALIZADOR = ["1111111", "1000001", "1011101", "1011101", "1011101", "1000001", "1111111"];

const recorte = (m, linha, coluna) =>
  LOCALIZADOR.map((_, i) => m[linha + i].slice(coluna, coluna + 7).map(Number).join(""));

test("o tamanho cresce com o texto", () => {
  assert.equal(QRCode.gerar("a".repeat(14)).length, 21); // versão 1
  assert.equal(QRCode.gerar("a".repeat(15)).length, 25); // versão 2
  assert.equal(QRCode.gerar("a".repeat(213)).length, 57); // versão 10
});

test("acentos contam pelos bytes em UTF-8", () => {
  assert.equal(QRCode.gerar("ç".repeat(7)).length, 21);
  assert.equal(QRCode.gerar("ç".repeat(8)).length, 25);
});

test("os três cantos têm o desenho que a câmera procura", () => {
  const m = QRCode.gerar("https://exemplo.com/?mesa=1");
  const fim = m.length - 7;
  for (const [linha, coluna] of [[0, 0], [0, fim], [fim, 0]]) {
    assert.deepEqual(recorte(m, linha, coluna), LOCALIZADOR);
  }
});

test("a matriz é quadrada e só tem booleanos", () => {
  const m = QRCode.gerar("mesa");
  for (const linha of m) {
    assert.equal(linha.length, m.length);
    assert.ok(linha.every((v) => typeof v === "boolean"));
  }
});

test("texto longo demais é recusado", () => {
  assert.throws(() => QRCode.gerar("a".repeat(214)), RangeError);
});
