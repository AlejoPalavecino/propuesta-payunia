# Tienda Payunia (maqueta)

Propuesta de tienda online de Cumbres Digitales para Payunia, cerveza artesanal de Mendoza. HTML, CSS y JavaScript, sin dependencias ni compilación.

Los precios, las descripciones y los datos de la etiqueta trasera son de ejemplo. El nombre y el logo pertenecen a Payunia.

- `js/datos.js`: precios, estilos, textos y número de WhatsApp.
- `js/botella.js`: botellas que giran 360°. El vidrio se renderizó en Blender (Cycles) y WebGL proyecta la etiqueta sobre él.
- `js/tienda.js`: vitrina, pack, regalos, barriles y pedido.
- `img/etiquetas/`: etiqueta completa de cada cerveza, frente y dorso en una sola imagen de 360°.

Para verla en la computadora hace falta un servidor local, por ejemplo `python -m http.server`.
