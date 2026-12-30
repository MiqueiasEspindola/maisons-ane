// EDITE AQUI: dados da loja e dos produtos.
// preco: valor atual, com ponto (ex.: 14.50)
// antes: preço antigo; se existir, ele aparece riscado e o produto vira promoção
const LOJA = {
  nome: "Maison's Ane",
  whatsapp: "558892602060" // só números, com 55 e DDD
};
const PRODUTOS = [
  { nome: "Pulseira Flor de Nuvem", preco: 15, foto: "fotos/pulseira-01.jpg", descricao: "Florzinhas brancas peroladas em zigue-zague, com miolo prateado." },
  { nome: "Pulseira Girassol", preco: 15, foto: "fotos/pulseira-02.jpg", descricao: "Flores amarelo-claras, contas brancas e detalhes dourados." },
  { nome: "Pulseira Céu Dourado", preco: 15, foto: "fotos/pulseira-03.jpg", descricao: "Flores azul-claras, contas brancas e detalhes dourados." },
  { nome: "Pulseira Cereja", preco: 15, foto: "fotos/pulseira-05.jpg", descricao: "Flores brancas, contas vermelhas e detalhes dourados." },
  { nome: "Pulseira Rosa Pérola", preco: 15, foto: "fotos/pulseira-06.jpg", descricao: "Flores rosa, contas brancas e detalhes prateados." },
  { nome: "Pulseira Lavanda", preco: 14, antes: 15, foto: "fotos/pulseira-07.jpg", foco: "50% 70%", descricao: "Flores lilás, contas transparentes e detalhes prateados." },
  { nome: "Pulseira Azul Sereno", preco: 14, antes: 15, foto: "fotos/pulseira-08.jpg", descricao: "Flores azuis intercaladas com continhas douradas." },
  { nome: "Pulseira Rosa Cristal", preco: 14, antes: 15, foto: "fotos/pulseira-09.jpg", descricao: "Flores rosa-claras, contas rosa transparentes e detalhes dourados." },
  { nome: "Pulseira Margarida", preco: 13, antes: 15, foto: "fotos/pulseira-10.jpg", descricao: "Flores brancas em toda a volta, com miolo prateado." }
];
