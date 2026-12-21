# Proxy de la API oficial con Cloudflare Workers

Este Worker consulta directamente la API REST del Ministerio. No almacena ni modifica precios.

## Despliegue inicial

1. Crear/iniciar sesión en una cuenta de Cloudflare: https://dash.cloudflare.com/
2. Instalar Wrangler y autenticarlo:
   `npm install -g wrangler`
   `wrangler login`
3. Desde esta carpeta, desplegar:
   `wrangler deploy`
4. Crear el secreto del Worker:
   `wrangler secret put AUTH_TOKEN`
   Introducir un token aleatorio largo (mínimo 32 caracteres). No guardarlo en Git.
5. (Opcional) configurar la URL oficial alternativa:
   `wrangler secret put API_URL`
   Si se omite, usa el endpoint principal del Ministerio.

## Conectar GitHub Actions

En el repositorio GitHub, abrir Settings → Secrets and variables → Actions y crear:

- `GASOLINERAS_PROXY_URL`: URL pública del Worker, por ejemplo `https://gasolineras-ministerio-proxy.<tu-subdominio>.workers.dev`.
- `GASOLINERAS_PROXY_TOKEN`: exactamente el mismo token configurado como `AUTH_TOKEN` en Cloudflare.

El workflow intenta primero el proxy. Si no está configurado o falla, continúa con las fuentes oficiales directas y el XLS. El script sigue exigiendo fecha de hoy y volumen íntegro antes de reemplazar el catálogo.

## Comprobación

Llamar al Worker sin token debe devolver HTTP 401. Con el token correcto debe devolver JSON con `ListaEESSPrecio` y al menos 5.000 estaciones. No publicar el resultado si la fecha no es la de hoy; esa validación también se realiza en el script Python.
