// Gerador de QR Code sem bibliotecas (norma ISO/IEC 18004).
// Cobre as versões 1 a 10 no modo byte, com correção de erros M:
// cabem até 213 bytes, e a leitura resiste a cerca de 15% de dano.

const QRCode = (() => {
  "use strict";

  // Uma posição por versão; a versão 0 não existe.
  const TOTAL_BYTES = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
  const CORRECAO_POR_BLOCO = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
  const BLOCOS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const ALINHAMENTO = [
    [], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]
  ];
  const MAIOR_VERSAO = 10;

  const MASCARAS = [
    (l, c) => (l + c) % 2 === 0,
    (l) => l % 2 === 0,
    (l, c) => c % 3 === 0,
    (l, c) => (l + c) % 3 === 0,
    (l, c) => (Math.floor(l / 2) + Math.floor(c / 3)) % 2 === 0,
    (l, c) => ((l * c) % 2) + ((l * c) % 3) === 0,
    (l, c) => (((l * c) % 2) + ((l * c) % 3)) % 2 === 0,
    (l, c) => (((l + c) % 2) + ((l * c) % 3)) % 2 === 0
  ];

  const bytesDeDados = (versao) => TOTAL_BYTES[versao] - CORRECAO_POR_BLOCO[versao] * BLOCOS[versao];
  const bit = (valor, posicao) => ((valor >>> posicao) & 1) === 1;

  /* ---------- Correção de erros (Reed-Solomon) ---------- */

  // Multiplicação no corpo finito GF(256), com o polinômio 0x11D.
  function multiplicar(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }

  function polinomioGerador(grau) {
    const coeficientes = Array(grau).fill(0);
    coeficientes[grau - 1] = 1;
    let raiz = 1;
    for (let i = 0; i < grau; i++) {
      for (let j = 0; j < grau; j++) {
        coeficientes[j] = multiplicar(coeficientes[j], raiz);
        if (j + 1 < grau) coeficientes[j] ^= coeficientes[j + 1];
      }
      raiz = multiplicar(raiz, 2);
    }
    return coeficientes;
  }

  function correcao(dados, gerador) {
    const resto = Array(gerador.length).fill(0);
    for (const byte of dados) {
      const fator = byte ^ resto.shift();
      resto.push(0);
      gerador.forEach((coeficiente, i) => { resto[i] ^= multiplicar(coeficiente, fator); });
    }
    return resto;
  }

  /* ---------- Texto para bytes ---------- */

  const bitsDoTamanho = (versao) => (versao < 10 ? 8 : 16);

  function escolherVersao(tamanho) {
    for (let versao = 1; versao <= MAIOR_VERSAO; versao++) {
      if (4 + bitsDoTamanho(versao) + tamanho * 8 <= bytesDeDados(versao) * 8) return versao;
    }
    throw new RangeError("Texto longo demais para o QR Code.");
  }

  function codificar(bytes, versao) {
    const bits = [];
    const juntar = (valor, quantos) => {
      for (let i = quantos - 1; i >= 0; i--) bits.push((valor >>> i) & 1);
    };
    const capacidade = bytesDeDados(versao) * 8;

    juntar(0b0100, 4); // modo byte
    juntar(bytes.length, bitsDoTamanho(versao));
    for (const byte of bytes) juntar(byte, 8);
    juntar(0, Math.min(4, capacidade - bits.length));
    juntar(0, (8 - (bits.length % 8)) % 8);
    for (let enchimento = 0xec; bits.length < capacidade; enchimento ^= 0xec ^ 0x11) juntar(enchimento, 8);

    const dados = [];
    for (let i = 0; i < bits.length; i += 8) dados.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    return dados;
  }

  // Divide em blocos, calcula a correção de cada um e intercala tudo.
  function intercalar(dados, versao) {
    const quantos = BLOCOS[versao];
    const gerador = polinomioGerador(CORRECAO_POR_BLOCO[versao]);
    const menor = Math.floor(dados.length / quantos);
    const curtos = quantos - (dados.length % quantos);

    const blocos = [];
    let inicio = 0;
    for (let i = 0; i < quantos; i++) {
      const fim = inicio + menor + (i < curtos ? 0 : 1);
      const parte = dados.slice(inicio, fim);
      blocos.push({ dados: parte, correcao: correcao(parte, gerador) });
      inicio = fim;
    }

    const saida = [];
    for (let i = 0; i <= menor; i++) {
      for (const bloco of blocos) if (i < bloco.dados.length) saida.push(bloco.dados[i]);
    }
    for (let i = 0; i < gerador.length; i++) {
      for (const bloco of blocos) saida.push(bloco.correcao[i]);
    }
    return saida;
  }

  /* ---------- Desenho ---------- */

  // "fixos" marca os quadradinhos que não recebem dados nem máscara.
  function criarBase(versao) {
    const tamanho = 17 + versao * 4;
    const modulos = Array.from({ length: tamanho }, () => Array(tamanho).fill(false));
    const fixos = Array.from({ length: tamanho }, () => Array(tamanho).fill(false));
    const fixar = (linha, coluna, escuro) => {
      if (linha < 0 || coluna < 0 || linha >= tamanho || coluna >= tamanho) return;
      modulos[linha][coluna] = escuro;
      fixos[linha][coluna] = true;
    };

    for (let i = 0; i < tamanho; i++) {
      fixar(6, i, i % 2 === 0);
      fixar(i, 6, i % 2 === 0);
    }

    for (const [linha, coluna] of [[3, 3], [3, tamanho - 4], [tamanho - 4, 3]]) {
      for (let l = -4; l <= 4; l++) {
        for (let c = -4; c <= 4; c++) {
          const distancia = Math.max(Math.abs(l), Math.abs(c));
          fixar(linha + l, coluna + c, distancia !== 2 && distancia !== 4);
        }
      }
    }

    const centros = ALINHAMENTO[versao];
    const ultimo = centros.length - 1;
    centros.forEach((linha, i) => centros.forEach((coluna, j) => {
      const noCanto = (i === 0 && j === 0) || (i === 0 && j === ultimo) || (i === ultimo && j === 0);
      if (noCanto) return;
      for (let l = -2; l <= 2; l++) {
        for (let c = -2; c <= 2; c++) fixar(linha + l, coluna + c, Math.max(Math.abs(l), Math.abs(c)) !== 1);
      }
    }));

    if (versao >= 7) {
      let resto = versao;
      for (let i = 0; i < 12; i++) resto = (resto << 1) ^ ((resto >>> 11) * 0x1f25);
      const informacao = (versao << 12) | resto;
      for (let i = 0; i < 18; i++) {
        const a = tamanho - 11 + (i % 3);
        const b = Math.floor(i / 3);
        fixar(b, a, bit(informacao, i));
        fixar(a, b, bit(informacao, i));
      }
    }

    const desenharFormato = (mascara) => {
      const dados = mascara; // a correção M vale 00 nos dois bits da frente
      let resto = dados;
      for (let i = 0; i < 10; i++) resto = (resto << 1) ^ ((resto >>> 9) * 0x537);
      const formato = ((dados << 10) | resto) ^ 0x5412;

      for (let i = 0; i <= 5; i++) fixar(i, 8, bit(formato, i));
      fixar(7, 8, bit(formato, 6));
      fixar(8, 8, bit(formato, 7));
      fixar(8, 7, bit(formato, 8));
      for (let i = 9; i < 15; i++) fixar(8, 14 - i, bit(formato, i));

      for (let i = 0; i < 8; i++) fixar(8, tamanho - 1 - i, bit(formato, i));
      for (let i = 8; i < 15; i++) fixar(tamanho - 15 + i, 8, bit(formato, i));
      fixar(tamanho - 8, 8, true);
    };
    desenharFormato(0); // reserva o espaço antes de entrarem os dados

    return { tamanho, modulos, fixos, desenharFormato };
  }

  // Percorre em zigue-zague, de duas em duas colunas, da direita para a esquerda.
  function preencher({ tamanho, modulos, fixos }, bytes) {
    let i = 0;
    for (let direita = tamanho - 1; direita >= 1; direita -= 2) {
      if (direita === 6) direita = 5;
      const subindo = ((direita + 1) & 2) === 0;
      for (let passo = 0; passo < tamanho; passo++) {
        const linha = subindo ? tamanho - 1 - passo : passo;
        for (const coluna of [direita, direita - 1]) {
          if (fixos[linha][coluna] || i >= bytes.length * 8) continue;
          modulos[linha][coluna] = bit(bytes[i >>> 3], 7 - (i & 7));
          i++;
        }
      }
    }
  }

  // Aplicar a mesma máscara duas vezes desfaz o efeito.
  function aplicarMascara({ tamanho, modulos, fixos }, mascara) {
    for (let l = 0; l < tamanho; l++) {
      for (let c = 0; c < tamanho; c++) {
        if (!fixos[l][c] && MASCARAS[mascara](l, c)) modulos[l][c] = !modulos[l][c];
      }
    }
  }

  // Quanto menor a nota, mais fácil a leitura pela câmera.
  function penalidade(modulos) {
    const tamanho = modulos.length;
    const colunas = modulos.map((_, c) => modulos.map((linha) => linha[c]));
    let nota = 0;

    for (const faixa of [...modulos, ...colunas]) {
      const texto = faixa.map(Number).join("");
      for (const [sequencia] of texto.matchAll(/0{5,}|1{5,}/g)) nota += sequencia.length - 2;
      for (let i = 0; i + 11 <= tamanho; i++) {
        const trecho = texto.slice(i, i + 11);
        if (trecho === "10111010000" || trecho === "00001011101") nota += 40;
      }
    }

    let escuros = 0;
    for (let l = 0; l < tamanho; l++) {
      for (let c = 0; c < tamanho; c++) {
        const cor = modulos[l][c];
        if (cor) escuros++;
        if (l + 1 < tamanho && c + 1 < tamanho &&
            cor === modulos[l][c + 1] && cor === modulos[l + 1][c] && cor === modulos[l + 1][c + 1]) nota += 3;
      }
    }
    return nota + Math.floor(Math.abs((escuros * 100) / (tamanho * tamanho) - 50) / 5) * 10;
  }

  // Devolve uma matriz de booleanos: true é um quadradinho escuro.
  function gerar(texto) {
    const bytes = [...new TextEncoder().encode(texto)];
    const versao = escolherVersao(bytes.length);
    const base = criarBase(versao);
    preencher(base, intercalar(codificar(bytes, versao), versao));

    let melhor = 0;
    let menorNota = Infinity;
    for (let mascara = 0; mascara < MASCARAS.length; mascara++) {
      aplicarMascara(base, mascara);
      base.desenharFormato(mascara);
      const nota = penalidade(base.modulos);
      if (nota < menorNota) {
        menorNota = nota;
        melhor = mascara;
      }
      aplicarMascara(base, mascara);
    }
    aplicarMascara(base, melhor);
    base.desenharFormato(melhor);
    return base.modulos;
  }

  return { gerar };
})();

if (typeof module !== "undefined") module.exports = QRCode;
