# Cardápio Digital com QR Code

Cardápio de um restaurante fictício, o Boteco Meia-Parede, feito com HTML, CSS e JavaScript puros.

**Testar:** https://leonidascsnt.github.io/cardapio-digital/?mesa=5

## O que faz

- Mostra o cardápio por categoria, com busca que ignora acentos.
- Monta o pedido, soma o total e gera um resumo em letras grandes para mostrar ao garçom.
- Cria e imprime uma placa com QR Code para cada mesa. Ao apontar a câmera, o cardápio abre já com o número dela.

Não há pagamento nem envio do pedido. Ele fica só no navegador de quem usa, até a aba ser fechada.

## Como foi feito

- O gerador de QR Code foi escrito para este projeto, sem bibliotecas. Ele segue a norma ISO/IEC 18004 nas versões 1 a 10, com correção de erros Reed-Solomon.
- Os preços são guardados em centavos inteiros, para a soma nunca errar por arredondamento.
- As regras do pedido ficam separadas da tela, o que permite testá-las sem navegador.

## Rodar no computador

Abra o arquivo `index.html`. Não é preciso instalar nada.

## Testes

Precisa do Node.js 22.

```
npm test
```

## Organização

- `js/dados.js`: nome do restaurante, itens e preços
- `js/pedido.js`: regras do pedido e da busca
- `js/qrcode.js`: gerador de QR Code
- `js/cardapio.js` e `index.html`: tela do cardápio
- `js/mesas.js` e `mesas.html`: placas das mesas
- `tests`: testes automáticos