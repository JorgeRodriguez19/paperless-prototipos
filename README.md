# Prototipos Paperless — Diltex Brands

Sitio con los dos prototipos interactivos del proceso **Paperless de Cuentas por Pagar** de Diltex
Brands. Material de **capacitación**: funciona con datos de prueba locales, no se conecta a
SharePoint y no modifica ninguna factura real.

| Ruta | Aplicación |
|---|---|
| `/` | Página de inicio con los dos accesos |
| `/sello-de-recibido/` | *Paperless \| Recepción de mercancía* (etapa 1) |
| `/vale-de-entrada/` | *Paperless \| Vale de entrada* (etapa 2) |
| `/healthz` | Sonda de salud (devuelve `ok`) |

Desarrollado por **Devol**.

---

## Correr en local

```bash
npm start                  # http://localhost:3000
```

No hay dependencias que instalar: el servidor usa sólo módulos de Node (requiere Node 18 o mayor).

---

## Desplegar en Railway

1. En [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo** y elige este
   repositorio.
2. Railway detecta el `package.json`, instala nada y arranca con `npm start`. No hay que configurar
   comando de build.
3. En **Settings → Networking → Generate Domain** para obtener la URL pública.

**No configures la variable `PORT`.** Railway la inyecta sola y el servidor la lee de
`process.env.PORT`. Si la defines a mano puedes romper el despliegue.

Cada `git push` a la rama principal vuelve a desplegar automáticamente.

### Proteger el sitio con contraseña (opcional)

Por omisión el sitio queda **público**. Para pedir usuario y contraseña, en Railway →
**Variables** agrega:

| Variable | Valor |
|---|---|
| `SITIO_PASSWORD` | la contraseña que quieras |
| `SITIO_USUARIO` | *(opcional)* el usuario; si no la pones, queda `diltex` |

Con eso el navegador pide credenciales al entrar (HTTP Basic). Para volverlo público, borra
`SITIO_PASSWORD`.

> Es una protección sencilla, suficiente para que la URL no quede abierta a cualquiera que la
> encuentre. No es un sistema de cuentas: la contraseña es la misma para todos.

---

## Actualizar los prototipos

**La fuente de verdad NO está en este repositorio.** Los prototipos se editan en las carpetas de
trabajo del proyecto:

```
..\Sello Recibido\prototipo\index.html
..\Vale de Entrada\prototipo\index.html
```

Lo que hay en `public/sello-de-recibido/` y `public/vale-de-entrada/` son **copias**. Después de
editar un prototipo:

```bash
npm run sync               # copia los index.html y las imágenes a public/
git add -A
git commit -m "Actualiza los prototipos"
git push                   # Railway redespliega solo
```

Si te saltas el `npm run sync`, el sitio publicado se queda con la versión vieja.

`sync.js` necesita que las carpetas de trabajo estén junto a este repositorio (`..\Sello Recibido\`,
`..\Vale de Entrada\`). Si clonas el repo en otra máquina que no las tenga, el script falla — pero el
sitio funciona igual, porque `public/` va commiteado.

---

## Estructura

```
server.js          servidor estático, sin dependencias
sync.js            copia los prototipos desde las carpetas de trabajo
package.json
public/
  index.html       página de inicio
  404.html
  sello-de-recibido/{index.html, img/}
  vale-de-entrada/{index.html, img/}
```

---

## Notas

* El servidor sirve **sólo** el contenido de `public/`. Intentar salirse con `../` devuelve 404.
* El HTML se manda con `Cache-Control: no-cache` para que una actualización se vea de inmediato;
  las imágenes se cachean un día.
* La página de inicio y la de 404 llevan `noindex, nofollow`, pero los prototipos en sí **no**.
  Si el sitio va a quedar público y no quieres que Google lo indexe, lo más simple es ponerle
  contraseña con `SITIO_PASSWORD`.
* Cada prototipo trae un **panel de pruebas** que no existe en la app real: cambiar de usuario, ver
  variables y colecciones, y reiniciar los datos. Se puede ocultar con `?panel=0`.
* Parámetros de URL útiles para capturas: `?panel=0&vista=<preset>`. Los presets están listados en el
  `REGLAS-Y-HALLAZGOS.md` de cada app.
