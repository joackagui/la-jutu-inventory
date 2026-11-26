# La Jut'u — inventario

App web interna de inventario para **La Jut'u — Alimentos Naturales** (La Paz, Bolivia): stock con botones + / −, productos con varios tamaños, catálogo en PDF listo para WhatsApp y ajustes. Se instala en el celular como una app (PWA).

Hecha con React + Vite + TypeScript, Tailwind CSS v4, Supabase (base de datos y login) y @react-pdf/renderer. El diseño está en [design/DESIGN.md](design/DESIGN.md).

---

## Para la dueña

<table>
<tr>
<td width="50%"><img src="docs/img/user-1-login.png" alt="Pantalla para entrar" width="260"></td>
<td><b>1. Entra.</b> Abre la app desde el ícono de la mascota en tu celular. Escribe tu correo y tu contraseña y toca <b>Entrar</b>. La app te recuerda: no tendrás que hacerlo cada vez.</td>
</tr>
<tr>
<td><img src="docs/img/user-2-inventory.png" alt="Inventario con botones más y menos" width="260"></td>
<td><b>2. Cuenta lo que tienes.</b> Cuando vendas un frasco, toca <b>−</b>. Cuando prepares más, toca <b>+</b>. El número grande es lo que te queda. Arriba puedes elegir una categoría o buscar por nombre.</td>
</tr>
<tr>
<td><img src="docs/img/user-3-new-product.png" alt="Formulario de producto nuevo" width="260"></td>
<td><b>3. Agrega o cambia un producto.</b> Toca <b>+ Nuevo producto</b> (abajo) o <b>Editar</b> en una tarjeta. Sigue los pasos: qué es, nombre, con qué está endulzado, color, foto, tamaños y precios. Al final toca <b>Guardar</b>. Si borras algo por error, toca <b>Deshacer</b>.</td>
</tr>
<tr>
<td><img src="docs/img/user-4-catalog.png" alt="Catálogo en PDF" width="260"></td>
<td><b>4. Manda el catálogo.</b> Toca <b>Catálogo</b> (arriba). Deja marcadas las categorías que quieras mostrar; el catálogo solo muestra lo que tiene stock. Toca <b>Enviar por WhatsApp</b> y elige el chat del cliente.</td>
</tr>
<tr>
<td><img src="docs/img/user-5-menu.png" alt="Menú con WhatsApp y Ajustes" width="260"></td>
<td><b>5. Usa el Menú.</b> <b>Copiar enlace de WhatsApp</b> copia tu enlace para pegarlo en un chat. En <b>Ajustes</b> cambias los puntos de entrega, el mensaje de WhatsApp, los tamaños rápidos, ves quién movió el stock y recuperas productos borrados.</td>
</tr>
</table>

Si sale **"Sin conexión"**, revisa el wifi o los datos y toca **Volver a intentar**.

---

## Correrlo en local

Necesitas Node 22 o más nuevo.

```bash
npm install
cp .env.example .env.local   # y completa los valores (ver abajo)
npm run dev                  # http://localhost:5173
```

`.env.local` (nunca se sube a git):

| Variable | Para qué |
| --- | --- |
| `VITE_SUPABASE_URL` | URL del proyecto de Supabase (Project Settings → API) |
| `VITE_SUPABASE_ANON_KEY` | Clave pública `anon` del mismo lugar |
| `TEST_USER_EMAIL` / `TEST_USER_PASSWORD` | Usuario de prueba, solo para `npm run test:e2e` |

Comandos:

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Revisa tipos y arma `dist/` |
| `npm run lint` | Revisa el código con oxlint |
| `npm run test:e2e` | Pruebas de punta a punta con Playwright (usa el Chrome instalado y la base real; borra lo que crea) |
| `npm run mascot` | Regenera los íconos de la mascota en `public/brand/` |

La base de datos está en `supabase/migrations/` (con RLS en todas las tablas). Los cambios se aplican como una migración nueva.

---

## Desplegarlo en Vercel

1. Entra a [vercel.com](https://vercel.com) con tu cuenta de GitHub → **Add New… → Project**.
2. En **Import Git Repository** busca `joackagui/la-jutu-inventory` y toca **Import**. Si no aparece (es privado), toca **Adjust GitHub App Permissions** y dale acceso a ese repositorio.
3. Vercel detecta **Vite** solo. Deja *Build Command* `npm run build` y *Output Directory* `dist`.
4. Abre **Environment Variables** y agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (los mismos valores de `.env.local`), marcadas para *Production*, *Preview* y *Development*. Las de prueba (`TEST_USER_…`) **no** van en Vercel.
5. Toca **Deploy**. Al terminar tendrás una dirección como `https://la-jutu-inventory.vercel.app`. `vercel.json` ya redirige todas las rutas a la app.
6. Si luego cambias una variable, haz **Deployments → … → Redeploy**: las variables `VITE_` se meten en la app al construirla.

### Dominio de Vercel en Supabase

1. En [supabase.com](https://supabase.com/dashboard) abre el proyecto → **Authentication → URL Configuration**.
2. En **Site URL** pon la dirección de Vercel, por ejemplo `https://la-jutu-inventory.vercel.app`.
3. En **Redirect URLs** toca **Add URL** y agrega `https://la-jutu-inventory.vercel.app/**` (y `http://localhost:5173/**` para trabajar en local).
4. Guarda. Esto hace que los correos de Supabase (invitación, cambiar contraseña) lleven a la app y no a `localhost`.

### Que Supabase no se pause

El plan gratis de Supabase pausa el proyecto tras una semana sin uso. [.github/workflows/keep-supabase-awake.yml](.github/workflows/keep-supabase-awake.yml) hace una consulta pequeña cada 3 días. Necesita dos secrets en GitHub:

1. En GitHub abre el repositorio → **Settings → Secrets and variables → Actions**.
2. Toca **New repository secret**, nombre `SUPABASE_URL`, valor igual a `VITE_SUPABASE_URL` → **Add secret**.
3. Otra vez **New repository secret**, nombre `SUPABASE_ANON_KEY`, valor igual a `VITE_SUPABASE_ANON_KEY`.
4. Para probarlo: pestaña **Actions → Keep Supabase awake → Run workflow**. Debe terminar en verde con `HTTP 200`.

Las pruebas con Playwright no corren en GitHub: tocan la base real y necesitan el usuario de prueba, así que se corren en local.
