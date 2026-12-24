// Datos de la tienda. Precios, textos y número de WhatsApp se cambian acá.
// Los precios, las descripciones y los datos de servicio son de ejemplo hasta que Payunia los confirme.
const TIENDA = { whatsapp: '5492615123839', botella: 4500, pack: 24000, estuche: 18500 };
const CERVEZAS = [
  { id: 'golden', nombre: 'Golden Ale', lineas: ['GOLDEN', 'ALE'], color: '#d39a17', cielo: '#eab63c', tinta: '#fff',
    frase: 'Rubia y liviana, la más fácil de compartir.', temp: '4 a 6 °C', va: 'Pizza y empanadas' },
  { id: 'ipa', nombre: 'IPA', lineas: ['IPA'], color: '#1f8038', cielo: '#4fae57', tinta: '#fff',
    frase: 'Lúpulo al frente y amargor marcado.', temp: '6 a 8 °C', va: 'Hamburguesas y picantes' },
  { id: 'irish', nombre: 'Irish Red', lineas: ['IRISH', 'RED'], color: '#a5262b', cielo: '#e2553f', tinta: '#fff',
    frase: 'Roja maltosa, con un dejo a caramelo.', temp: '7 a 9 °C', va: 'Asado y lomos' },
  { id: 'frutos', nombre: 'Frutos Rojos', lineas: ['FRUTOS', 'ROJOS'], color: '#532c86', cielo: '#a45fc4', tinta: '#fff',
    frase: 'Frutal y fresca, para la tarde.', temp: '4 a 6 °C', va: 'Quesos y postres' },
  { id: 'coco', nombre: 'Coco', lineas: ['COCO'], color: '#1279a8', cielo: '#4db3d6', tinta: '#fff',
    frase: 'Suave, con coco en el aroma y en el final.', temp: '4 a 6 °C', va: 'Rabas y mariscos' },
  { id: 'cream', nombre: 'Cream Stout', lineas: ['CREAM', 'STOUT'], color: '#1d1c1b', cielo: '#b9a489', tinta: '#fff',
    frase: 'Negra y cremosa, con notas de café.', temp: '8 a 10 °C', va: 'Chocolate y ahumados' },
  { id: 'barley', nombre: 'Barley Wine', lineas: ['BARLEY', 'WINE'], color: '#c28550', cielo: '#e39a5c', tinta: '#17100b',
    frase: 'Intensa y con cuerpo, para tomar sin apuro.', temp: '10 a 12 °C', va: 'Quesos duros y nueces' },
  { id: 'sin', nombre: 'Irish Red sin alcohol', corto: 'Irish 0,0%', lineas: ['IRISH', 'RED'], color: '#b02a26', cielo: '#ee7a55', tinta: '#fff', sin: true,
    frase: 'La roja de siempre, con 0,0% de alcohol.', temp: '5 a 7 °C', va: 'Cualquier mediodía' }
];
