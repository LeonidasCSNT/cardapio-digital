// Página que cria e imprime uma placa com QR Code para cada mesa.

(() => {
  "use strict";

  const $ = (seletor) => document.querySelector(seletor);
  const SVG = "http://www.w3.org/2000/svg";
  const MARGEM = 4; // a norma pede quatro quadradinhos em branco em volta
  const MAIS_MESAS = 60;

  const local = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);

  function desenharQR(matriz, descricao) {
    let caminho = "";
    matriz.forEach((linha, y) => linha.forEach((escuro, x) => {
      if (escuro) caminho += `M${x} ${y}h1v1h-1z`;
    }));
    const lado = matriz.length + MARGEM * 2;
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", `${-MARGEM} ${-MARGEM} ${lado} ${lado}`);
    svg.setAttribute("shape-rendering", "crispEdges");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", descricao);
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", caminho);
    path.setAttribute("fill", "#14234a");
    svg.append(path);
    return svg;
  }

  function criarPlaca(mesa, endereco) {
    const li = document.createElement("li");
    li.className = "placa-mesa";
    const miolo = document.createElement("div");
    miolo.className = "placa-miolo";
    const titulo = document.createElement("h2");
    titulo.textContent = `Mesa ${mesa}`;
    const instrucao = document.createElement("p");
    instrucao.textContent = "Aponte a câmera do celular para ver o cardápio";
    const testar = document.createElement("a");
    testar.className = "testar";
    testar.href = `index.html?mesa=${mesa}`;
    testar.textContent = `Abrir a mesa ${mesa} aqui`;
    miolo.append(titulo, desenharQR(QRCode.gerar(endereco), `QR Code da mesa ${mesa}`), instrucao, testar);
    li.append(miolo);
    return li;
  }

  function mostrarErro(texto, campo) {
    $("#erro").textContent = texto;
    for (const input of [$("#quantas"), $("#endereco")]) {
      input.setAttribute("aria-invalid", String(input === campo));
    }
    $("#imprimir").disabled = Boolean(texto);
  }

  function atualizar() {
    const quantas = Number($("#quantas").value);
    const base = $("#endereco").value.trim();
    $("#placas").replaceChildren();

    if (!Number.isInteger(quantas) || quantas < 1 || quantas > MAIS_MESAS) {
      mostrarErro(`Escolha de 1 a ${MAIS_MESAS} mesas.`, $("#quantas"));
      return;
    }
    if (!Pedido.enderecoDaMesa(base, 1)) {
      mostrarErro("O endereço precisa começar com https:// ou http://.", $("#endereco"));
      return;
    }
    try {
      const mesas = Array.from({ length: quantas }, (_, i) => i + 1);
      $("#placas").append(...mesas.map((mesa) => criarPlaca(mesa, Pedido.enderecoDaMesa(base, mesa))));
      mostrarErro("", null);
    } catch (erro) {
      if (!(erro instanceof RangeError)) throw erro;
      mostrarErro("Esse endereço é longo demais para o QR Code. Use um mais curto.", $("#endereco"));
    }
  }

  $("#endereco").value = local ? RESTAURANTE.endereco : new URL("./", location.href).href;
  $("#nota").hidden = !local;
  $("#opcoes").addEventListener("input", atualizar);
  $("#opcoes").addEventListener("submit", (evento) => {
    evento.preventDefault();
    window.print();
  });
  atualizar();
})();
