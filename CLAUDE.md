# La Jut'u — app de inventario

Web app **interna** de inventario para La Jut'u, emprendimiento de alimentos naturales de la dueña (La Paz, Bolivia). Lema: "Alimentos Naturales". Fruta nacional (sin importados ni pesticidas), pelada a mano; la mermelada se hierve con azúcar morena y se envasa en frascos esterilizados.

Usuaria principal: la dueña, que sabe poco de tecnología. Todo en **español de Bolivia**, botones grandes, cero jerga.

## Categorías (5)

1. Mermeladas
2. Fruta deshidratada
3. Cueros de fruta
4. Pulpa de fruta
5. Miel (especial)

Cada producto tiene una o varias **presentaciones**: cantidad + unidad (`g`, `ml` o `unidades`) + precio en Bs + stock. Mermelada normal: 400 g.

Datos del negocio (nombre de la dueña, WhatsApp, Facebook, puntos de entrega, mensaje del catálogo): viven **solo** en la tabla `settings` de Supabase y se editan en la app (`/setup` y Ajustes). El repositorio es público: **nunca** escribir datos reales en el código, migraciones, pruebas, documentos ni capturas; usar ejemplos (`+591 70000000`, "Punto de entrega 1"). Las pruebas y capturas que necesiten datos del negocio interceptan Supabase con `page.route`, sin tocar la fila real de `settings`.

## Stack

- React + Vite + TypeScript
- Tailwind CSS v4, con los tokens de [design/DESIGN.md](design/DESIGN.md) declarados en `@theme`
- Supabase (base de datos y login)
- @react-pdf/renderer (lista de precios / inventario en PDF)
- vite-plugin-pwa (instalable en el celular)
- Deploy en Vercel

## Diseño

- Seguir **siempre** [design/DESIGN.md](design/DESIGN.md): colores, fuentes, tamaños, estados y reglas de accesibilidad. No inventar colores ni tamaños fuera de esos tokens.
- Para construir UI usar el skill **frontend-design**.
- Para el PDF y la pantalla de login usar el skill **design-taste-frontend**.
- En el repo solo está el logo con la mascota, `design/artwork/logo-mascot-round.jpeg` (`npm run mascot` genera `public/brand/mascot*.png`). Los demás artes tienen datos reales y viven en `design/private/`, que no se sube a git.

## Reglas de código

- Responder al usuario en español; código, comentarios, archivos, commits y base de datos en inglés; interfaz en español.

- **Código, comentarios, nombres de archivos, commits y base de datos en inglés; la interfaz para el usuario en español de Bolivia** (textos, botones, errores, nombres de categorías y frutas que se muestran, PDF).
- TypeScript estricto; nada de `any`.
- Componentes chicos y funcionales; una pantalla = un archivo en `src/pages/`.
- Estilos solo con clases de Tailwind basadas en los tokens; sin CSS suelto salvo la textura kraft y los detalles de DESIGN.md.
- Todo texto visible en español de Bolivia y sin jerga técnica; los mensajes de error explican qué hacer.
- Precios en Bs; guardarlos como número (centavos enteros o `numeric` en Supabase), nunca como texto.
- Nunca guardar claves en el código: usar variables de entorno (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) y activar RLS en todas las tablas.
- Validar los datos antes de guardar (precio y stock ≥ 0, cantidad > 0).
- Confirmar antes de borrar.

## Equivalencias español → inglés

Los pedidos llegan en español; en el código se usa el nombre en inglés.

| Español | Inglés (código / base de datos) |
| --- | --- |
| envase | `Package` (componente) |
| frasco / frasco de miel / bolsita / rollitos / vasito | `Jar` / `HoneyJar` / `Pouch` / `Rolls` / `Cup` |
| etiqueta | `Label` |
| repisa / despensa | `Shelf` / pantry |
| guía de estilo (`/style`) | `StyleGuide` |
| categoría | `category` / tabla `categories` |
| producto | `product` / tabla `products` |
| presentación | `variant` / tabla `variants` |
| cantidad / unidad / precio | `quantity` / `unit` / `price_bs` |
| movimiento de stock | `stock_movements` |
| ajustes | `settings` |
| cambiar stock | `change_stock()` (RPC) |
| orden | `sort_order` |
| foto / nota / activo | `photo_path` / `note` / `active` |
| tamaños rápidos | `quick_sizes` |
| puntos de entrega | `delivery_points` |
| mermelada / fruta deshidratada / cuero de fruta / pulpa de fruta / miel | `jam` / `dried_fruit` / `fruit_leather` / `fruit_pulp` / `honey` |
| marca / mascota | `brand` / `mascot` |
| color tinta / pastel | `-ink` / `-pastel` (tokens `--color-cat-<cat>-ink`) |
| turquesa / marino / rosa / crema / ocre / verde hoja | `teal` / `navy` / `pink` / `cream` / `ochre` / `leaf` |
| costura / vichy / festón / grito | `.stitch` / `.gingham` / `.scallop` / `.shout` |
| botón principal / acento / secundario | `btn-primary` / `btn-accent` / `btn-secondary` |

## Cómo trabajar

- **Antes de decidir cualquier cosa que cambie lo que ve la dueña** (pantallas, textos, flujos, colores, qué campos se piden), preguntar al usuario con **AskUserQuestion**.
- **No agregar a Claude como coautor en los commits** (sin `Co-Authored-By` ni menciones a Claude en el mensaje).

## Pruebas

- Usuario de prueba permanente en Supabase Auth (display_name "Prueba"); sus credenciales están en `.env.local` como `TEST_USER_EMAIL` y `TEST_USER_PASSWORD` (sin prefijo `VITE_`). Usarlo para entrar en las pruebas con Playwright; no borrarlo, nunca mostrar la contraseña ni escribirla en archivos que se suben a git.
- Los productos creados para probar en la base real se borran por completo al terminar.
- Pruebas permanentes en `tests/` (`npm run test:e2e`, Playwright con el Chrome instalado). Todo producto de prueba empieza con `E2E ` y se borra solo; correrlas antes de cada commit que toque flujos.

## Git workflow

- Al terminar cada tarea que cambie archivos (un prompt de la guía o cualquier cambio pedido), hacer commit y push a `origin main`.
- Antes del commit: correr `npm run build` y `npm run lint`; si fallan, arreglar primero. Correr `git status` y confirmar que `.env.local`, `.playwright-mcp/` y `.claude/skills/` no se suben.
- Mensajes en inglés con Conventional Commits (`feat:`, `fix:`, `refactor:`, `style:`, `docs:`, `chore:`); un commit por tarea terminada, no por cada archivo.
- Nunca `git push --force` ni reescribir el historial.
- Nunca agregar a Claude como coautor: sin `Co-Authored-By` ni "Generated with Claude Code" en commits ni PRs. `.claude/settings.json` desactiva esa atribución automática.
