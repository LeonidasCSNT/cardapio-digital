// Edite este arquivo para mudar o cardápio.
// Preços em centavos: 3800 é R$ 38,00.
// Cada "id" precisa ser único e não deve mudar depois de publicado.

const RESTAURANTE = {
  nome: "Boteco Meia-Parede",
  // Usado nos QR Codes quando a página das mesas é aberta direto do computador.
  endereco: "https://leonidascsnt.github.io/cardapio-digital/"
};

const CATEGORIAS = [
  {
    id: "petiscos",
    nome: "Petiscos",
    itens: [
      { id: "bolinho-bacalhau", nome: "Bolinho de bacalhau", descricao: "Seis unidades, com limão e azeite.", preco: 3800 },
      { id: "bolinho-feijoada", nome: "Bolinho de feijoada", descricao: "Quatro unidades, recheadas com couve e bacon.", preco: 3400 },
      { id: "pastel-queijo", nome: "Pastel de queijo", descricao: "Quatro unidades, fritas na hora. Sem carne.", preco: 2600 },
      { id: "aipim-frito", nome: "Aipim frito", descricao: "Com manteiga de garrafa. Sem carne.", preco: 2800 },
      { id: "torresmo", nome: "Torresmo de rolo", descricao: "Fatias crocantes, com limão e melaço.", preco: 3600 },
      { id: "caldinho-feijao", nome: "Caldinho de feijão", descricao: "Feijão-preto batido, torresmo e cheiro-verde.", preco: 1600 }
    ]
  },
  {
    id: "pratos",
    nome: "Pratos",
    itens: [
      { id: "feijoada", nome: "Feijoada", descricao: "Arroz, couve, farofa e laranja. Para uma pessoa.", preco: 5400 },
      { id: "picadinho", nome: "Picadinho carioca", descricao: "Carne na ponta da faca, arroz, feijão, ovo frito e banana.", preco: 4600 },
      { id: "oswaldo-aranha", nome: "Filé à Oswaldo Aranha", descricao: "Filé com alho frito, batata portuguesa, arroz e farofa de ovo.", preco: 6800 },
      { id: "moqueca-banana", nome: "Moqueca de banana-da-terra", descricao: "Leite de coco, dendê, arroz e farofa. Sem carne.", preco: 4200 }
    ]
  },
  {
    id: "sanduiches",
    nome: "Sanduíches",
    itens: [
      { id: "pernil", nome: "Pernil com abacaxi", descricao: "Pernil assado, abacaxi na chapa e pão francês.", preco: 2900 },
      { id: "milanesa", nome: "Filé à milanesa", descricao: "Filé empanado, queijo, tomate e maionese da casa.", preco: 3100 }
    ]
  },
  {
    id: "bebidas",
    nome: "Bebidas",
    itens: [
      { id: "chope", nome: "Chope claro", descricao: "Tulipa de 300 ml.", preco: 1100 },
      { id: "caipirinha", nome: "Caipirinha de limão", descricao: "Cachaça, limão-taiti e açúcar.", preco: 2200 },
      { id: "mate", nome: "Mate com limão", descricao: "Gelado, copo de 400 ml.", preco: 900 },
      { id: "suco-caju", nome: "Suco de caju", descricao: "Copo de 400 ml, com ou sem açúcar.", preco: 1200 },
      { id: "agua", nome: "Água mineral", descricao: "Garrafa de 500 ml, com ou sem gás.", preco: 600 }
    ]
  },
  {
    id: "sobremesas",
    nome: "Sobremesas",
    itens: [
      { id: "pudim", nome: "Pudim de leite", descricao: "Fatia com bastante calda.", preco: 1600 },
      { id: "romeu-julieta", nome: "Romeu e Julieta", descricao: "Goiabada cascão e queijo minas.", preco: 1500 }
    ]
  }
];

// Os testes rodam no Node.js; no navegador este trecho é ignorado.
if (typeof module !== "undefined") module.exports = { RESTAURANTE, CATEGORIAS };
