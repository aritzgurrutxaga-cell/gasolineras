# Mantenimiento y validación

## Arquitectura de publicación

La web pública se genera y publica desde la rama `main`. Los datos de precios se obtienen de las fuentes oficiales del Ministerio; el proceso de actualización escribe `precios_gasolineras.json` y regenera las páginas SEO y los ficheros de recomendación e histórico.

## Workflows

- `.github/workflows/update_precios.yml`: actualización programada y publicación en `main`. Este proceso tiene permisos de escritura y no debe ejecutarse desde ramas de desarrollo.
- `.github/workflows/tests.yml`: comprobaciones de ramas y pull requests. Solo necesita permisos de lectura; no publica ni modifica datos.

## Pruebas locales

Con Python 3.11:

```bash
python -m pip install requests
python -m unittest discover -s tests -v
python -m compileall -q .
```

Para comprobar la sintaxis de los scripts del navegador, con Node.js:

```bash
node --check app.js
node --check diario.js
node --check itinerario.js
node --check recomendacion.js
```

## Reglas para cambios seguros

1. Trabajar en una rama distinta de `main`.
2. No cambiar las URLs públicas ni los nombres de los ficheros de datos sin una migración compatible.
3. No publicar datos cuya fecha de origen no pueda verificarse.
4. Si falla la descarga de todas las fuentes oficiales, conservar el JSON anterior y hacer fallar el workflow.
5. Antes de integrar cambios, comprobar el workflow de pruebas y revisar la web generada.
6. No desplegar ni fusionar una rama de desarrollo como sustituto de una validación funcional.

## Límites de la validación automatizada

Las pruebas unitarias no sustituyen una comprobación real en navegador. La geolocalización, el mapa Leaflet, el cálculo de rutas OSRM, la PWA y los enlaces externos requieren pruebas funcionales adicionales.
