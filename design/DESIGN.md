# La Jut'u — Sistema de diseño

Dirección: **"Etiqueta sobre kraft"**. La app se siente como las etiquetas de los frascos pegadas sobre papel kraft: colores de etiqueta, detalles hechos a mano (costura punteada, precios manuscritos, tapas con tela) y una sola marca para las 5 categorías.

Usuaria principal: la dueña, que sabe poco de tecnología. Todo en español de Bolivia, botones grandes, cero jerga. Ante la duda, más grande y más simple.

## 1. Origen (design/artwork/)

**Familia Mermeladas (16 nov):** logotipo "La Jut'u" blanco y redondeado con contorno azul marino; mascota (niña de pelo rizado) entre flores rosadas y hojas turquesa; etiquetas ovaladas con color por fruta (Locoto rojo guindo, Durazno durazno, Frutilla frambuesa, Ciruela vino, Papaya mostaza, Piña verde claro, Higo violeta, Tuna naranja), franja rosada inferior con "Producto 100% natural y sin conservantes · Pedidos: 70000000", y titular turquesa en mayúsculas gruesas ("DELICIOSAS MERMELADAS DE FRUTA NATURAL").

**Familia Alimentos Naturales (18 nov):** misma mascota con flores violetas y hojas verdes, lema "Alimentos Naturales", fondos de fruta (kiwi, frutilla, pera, durazno, plátano) y la lista "Mermeladas, fruta deshidratada, cueros de fruta, pulpa de fruta".

> ⚠️ La etiqueta física de la foto (16.24.37) dice **70000001**. El número correcto es **70000000**. Nunca copiar el número de ese arte.

Datos de marca que pueden aparecer en la app y el PDF:

- Lema: **Alimentos Naturales** (las etiquetas de mermelada dicen "Sabor Natural").
- WhatsApp: **+591 70000000** · Facebook: **La Jut'u**.
- Entregas: Punto de entrega 1, Punto de entrega 2, Punto de entrega 3 y Punto de entrega 4.

## 2. Colores

### Base de marca

| Token | Hex | Uso |
| --- | --- | --- |
| `--color-teal` | `#0E6F7A` | Títulos, botón principal, foco |
| `--color-navy` | `#23305E` | Texto principal, contornos (como el del logo) |
| `--color-pink` | `#E8457E` | Categoría Mermeladas, franjas tipo etiqueta |
| `--color-pink-pastel` | `#F7B8CF` | Fondos de etiqueta, avisos suaves |
| `--color-kraft` | `#EBDCC3` | Fondo de la app |
| `--color-cream` | `#FBF6EC` | Tarjetas, campos de formulario, "papel" |
| `--color-ochre` | `#C9A15A` | Bordes de costura, categoría Miel |
| `--color-violet` | `#7457D8` | Categoría Fruta deshidratada |
| `--color-leaf` | `#4E9A2E` | Categoría Cueros de fruta, estado "hay stock" |

Sombra y error (derivados, no de los artes):

| Token | Hex | Uso |
| --- | --- | --- |
| `--color-shadow` | `#23305E` al 18 % | Sombras planas |
| `--color-error` | `#B3261E` | Mensajes de error, "sin stock" |

### Categorías

Cada categoría tiene un **color de etiqueta** (relleno, franjas, iconos grandes) y un **color tinta** (más oscuro, el único permitido para texto de tamaño normal). Siempre sobre la misma base kraft/crema.

| Categoría | Etiqueta | Tinta (texto) | Pastel (fondo suave) |
| --- | --- | --- | --- |
| Mermeladas | `#E8457E` rosa | `#B8235A` | `#F7B8CF` |
| Fruta deshidratada | `#7457D8` violeta | `#5B3FC0` | `#DCD3F7` |
| Cueros de fruta | `#4E9A2E` verde hoja | `#2F6B1A` | `#D3E8C6` |
| Pulpa de fruta | `#E07B39` durazno | `#9A4A12` | `#F8D5BC` |
| Miel (especial) | `#C9A15A` ocre miel | `#7A5A1E` | `#F1E2C2` |

Tokens: `--color-cat-jam`, `--color-cat-jam-ink`, `--color-cat-jam-pastel`, y así para `dried-fruit`, `fruit-leather`, `fruit-pulp`, `honey`.

### Colores de fruta (selector)

Para el color de etiqueta de cada producto. Se muestran como óvalo de etiqueta con el nombre debajo (nunca solo color). Salen de los artes cuando existen.

| Nombre | Hex | Texto encima |
| --- | --- | --- |
| Frutilla | `#C8234A` | blanco |
| Durazno | `#F4B26B` | marino |
| Durazno macerado | `#DE8F45` | marino |
| Ciruela | `#5A2340` | blanco |
| Piña | `#F4D03F` | marino |
| Papaya | `#E9A72C` | marino |
| Locoto | `#7A1F1A` | blanco |
| Mora | `#3B1F4A` | blanco |
| Higo | `#3A1420` | blanco |
| Tuna | `#E86A2C` | marino |
| Maracuyá | `#F2C230` | marino |
| Mango | `#F8B81E` | marino |
| Kiwi | `#8DB33A` | marino |
| Pera | `#D6D25A` | marino |
| Plátano | `#F5DC6A` | marino |
| Manzana | `#E0B356` | marino |
| Miel | `#C9A15A` | marino |

## 3. Tipografía

Google Fonts: `Fredoka` (500, 600, 700), `Caveat` (600, 700), `Montserrat` (800).

| Rol | Fuente | Uso |
| --- | --- | --- |
| Logotipo y títulos | Fredoka 700 | "La Jut'u", títulos de pantalla y tarjeta |
| Texto y botones | Fredoka 500/600 | Todo lo demás (redonda y fácil de leer) |
| Precios y notas | Caveat 700 | "Bs 25", notas a mano, "¡quedan 3!" |
| Frases en mayúsculas | Montserrat 800 | Encabezados de sección cortos, como el titular de los artes |

Escala (base **18px**, nada de texto por debajo de 16px y solo en datos secundarios):

| Token | Tamaño / interlineado | Uso |
| --- | --- | --- |
| `--text-sm` | 16px / 1.4 | Datos secundarios (fecha, unidad) |
| `--text-base` | 18px / 1.5 | Texto normal, campos |
| `--text-lg` | 20px / 1.5 | Botones, etiquetas de campo |
| `--text-xl` | 24px / 1.3 | Nombre de producto |
| `--text-2xl` | 30px / 1.2 | Título de pantalla |
| `--text-3xl` | 38px / 1.1 | Logotipo en cabecera |
| `--text-price` | 32px / 1 (Caveat) | Precios; Caveat se ve pequeña, por eso va grande |

Reglas: Montserrat 800 solo en mayúsculas y frases de ≤ 5 palabras con `letter-spacing: 0.02em`. Caveat nunca para instrucciones ni números de stock (se confunden 1 y 7): solo precio y notas decorativas. Los números de stock van en Fredoka 600 con `font-variant-numeric: tabular-nums`.

## 4. Espaciado, radios y sombras

Espaciado en múltiplos de 4px: `--space-1` 4, `--space-2` 8, `--space-3` 12, `--space-4` 16, `--space-6` 24, `--space-8` 32, `--space-12` 48. Margen lateral de pantalla 16px en móvil, 24px en tablet. Separación mínima entre botones: 12px.

Radios: `--radius-sm` 8px (chips), `--radius-md` 14px (campos, botones), `--radius-lg` 22px (tarjetas), `--radius-oval` 50% (óvalo de etiqueta, avatar de la mascota), `--radius-pill` 999px.

Sombras planas tipo papel (sin desenfoque, como una etiqueta pegada):

- `--shadow-paper`: `3px 3px 0 var(--color-shadow)` — tarjetas.
- `--shadow-button`: `0 4px 0 var(--color-navy)` — botón principal; al presionar baja a `0 1px 0` con `translateY(3px)`.
- `--shadow-raised`: `5px 6px 0 var(--color-shadow)` — tarjeta en hover/arrastre.

## 5. Detalles hechos a mano

- **Costura:** borde punteado interior en tarjetas: `outline: 2px dashed var(--color-ochre); outline-offset: -8px;` (en tarjetas de categoría, el color tinta de la categoría).
- **Precio manuscrito:** Caveat 700 en el color tinta de la categoría, levemente girado (`rotate(-3deg)`).
- **Tapa con tela:** encabezado de tarjeta de producto con patrón de cuadritos (vichy) del color de la fruta:

  ```css
  background:
    repeating-linear-gradient(0deg, rgb(255 255 255 / .35) 0 6px, transparent 6px 12px),
    repeating-linear-gradient(90deg, rgb(255 255 255 / .35) 0 6px, transparent 6px 12px),
    var(--fruta);
  ```

  con borde inferior festoneado (`radial-gradient` en `mask`) opcional.
- **Etiqueta ovalada:** óvalo de color de fruta con contorno blanco de 4px y franja rosada inferior, como en los frascos.
- **Logotipo:** Fredoka 700 blanco con contorno marino (`-webkit-text-stroke` + `paint-order: stroke fill`), ligeramente en arco solo en la pantalla de inicio.
- Mascota: usar la imagen de los artes recortada en círculo; no dibujar otra.

## 6. Textura kraft

Ruido SVG inline, sin imágenes externas, sobre `--color-kraft`:

```css
body {
  background-color: var(--color-kraft);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45 0 0 0 0 .32 0 0 0 0 .15 0 0 0 .10 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
```

Las tarjetas (`--color-cream`) no llevan textura: el texto siempre se lee sobre fondo liso.

## 7. Estados

| Estado | Regla |
| --- | --- |
| Hover | Tarjeta: `--shadow-raised` y `translate(-1px,-1px)`. Botón: aclarar 6 %. Solo si `@media (hover: hover)`. |
| Presionado | Botón baja 3px y la sombra se reduce (efecto de sello). |
| Foco (teclado) | `outline: 3px solid var(--color-teal); outline-offset: 3px;` sobre cualquier fondo; nunca quitarlo. Usar `:focus-visible`. |
| Deshabilitado | Fondo `#D9CDB6`, texto `#6B6252`, sin sombra, `cursor: not-allowed`. Siempre con texto que explique por qué ("Falta el precio"). |
| Cargando | El botón mantiene su tamaño y dice "Guardando…"; no spinners sueltos. |
| Error | Borde y texto `--color-error`, icono + frase simple ("No se pudo guardar. Revisa tu internet."). |
| Éxito | Aviso verde hoja pastel con texto tinta, se va solo a los 4 s. |
| Stock bajo / sin stock | Chip ocre "Quedan pocos" / chip rojo "Agotado", siempre con palabra, no solo color. |

## 8. Accesibilidad (obligatorio)

- **Contraste AA:** texto normal ≥ 4.5:1, texto grande (≥ 24px o ≥ 19px negrita) ≥ 3:1.
  - Seguros para texto sobre kraft y crema: marino (9.4:1), turquesa (4.4:1 sobre kraft → **solo grande**; 5.4:1 sobre crema), y todos los colores **tinta** de categoría.
  - Rosa, violeta, verde hoja, durazno y ocre **nunca** como texto normal: solo relleno, bordes o texto grande.
  - Sobre rosa y verde hoja, el texto blanco solo en tamaño grande; para botones usar turquesa o marino.
- **Objetivos táctiles:** mínimo **48×48px**; botones principales 56px de alto y ancho completo en móvil.
- Todo control con texto visible; los iconos solos necesitan `aria-label` y, en lo posible, palabra al lado.
- Nunca comunicar algo solo con color (stock, categoría, errores).
- Formularios: etiqueta visible arriba del campo (no placeholder como etiqueta), teclado numérico para precio y stock (`inputmode="decimal"` / `"numeric"`).
- Respetar `prefers-reduced-motion`: sin rotaciones ni transiciones de movimiento.
- Zoom hasta 200 % sin scroll horizontal.
- Confirmar antes de borrar, con botones "Sí, borrar" / "No, volver" (nunca "OK/Cancelar").

## 9. Lenguaje

Español de Bolivia, tú/usted cálido y corto. Precios como **Bs 25** (o "Bs 25,50"). Unidades: g, ml, unidades. Presentación por defecto de mermelada: 400 g.

Palabras: "Guardar", "Agregar producto", "¿Cuántos quedan?", "Precio", "Borrar". Evitar: "SKU", "item", "submit", "dashboard", "sincronizar", "error 500".
