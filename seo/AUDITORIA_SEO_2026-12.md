# Auditoría SEO — tomcatstorehn.com

**Fecha:** 1 de diciembre de 2026
**Método:** reglas de auditoría de [open-seo](https://github.com/every-app/open-seo) (`page-reporters.ts` y `multipage-checks.ts`) aplicadas a un rastreo completo del sitio, más Lighthouse móvil en la portada, el catálogo y una ficha de producto.
**Alcance:** 35 URLs rastreadas (26 del sitemap + 9 variantes con parámetros), 149 imágenes revisadas.

> No se usó la API de DataForSEO (palabras clave, backlinks y posiciones requieren una API key de pago). Esta auditoría cubre la parte técnica y on-page, que no la necesita.

---

## Resumen

El sitio está **en buen estado técnico**: todas las páginas responden 200, no hay enlaces ni imágenes rotas, no hay páginas huérfanas, todo está a 1 clic de la portada, cada página tiene canonical, Open Graph, `lang="es-HN"` y las fichas tienen datos estructurados `Product` + `BreadcrumbList` válidos. Lighthouse SEO: **100** en catálogo y fichas, **92** en portada.

Lo que falta es pulir: **títulos y descripciones demasiado largos** (Google los corta), **dos productos con contenido duplicado**, **dos páginas con dos H1**, y **velocidad de carga móvil** mejorable (LCP 3.2–3.9 s).

| Lighthouse móvil | Rendimiento | Accesibilidad | Buenas prácticas | SEO |
|---|---|---|---|---|
| Portada `/` | 77 | 96 | 96 | 92 |
| `/catalogo.html` | 88 | 96 | 96 | 100 |
| `/relojes/invicta-69237.html` | 88 | 97 | 96 | 100 |

*Nota: en el entorno de prueba Google Fonts y Google Tag Manager estaban bloqueados, así que los errores de consola de Lighthouse son de ese entorno, no del sitio.*

---

## Problemas encontrados (por prioridad)

### 🔴 Alta

**1. Contenido duplicado: Pagani Design Yatch Master**
`/relojes/pagani-design-yatch-master.html` y `/relojes/pagani-design-yatch-master-2.html` tienen el **mismo título, H1 y meta descripción**. Google probablemente indexe solo una.
→ Si son dos variantes (p. ej. colores), ponlo en el nombre: “Pagani Design Yacht Master — Esfera azul” / “— Esfera negra”, con descripción propia. Si es el mismo reloj, borra uno y redirige (301).
→ De paso: la grafía correcta es **“Yacht”**, no “Yatch” (es lo que la gente busca en Google). Corregir también el slug.

**2. Descripciones genéricas o duplicadas**
Estas tres fichas comparten la misma meta descripción “Reloj de 40mm Automatico Precio: L 4,200.00…”:
- `pagani-design-turbillon.html`
- `pagani-design-yatch-master.html`
- `pagani-design-yatch-master-2.html`

Y `invicta-69237.html` tiene la descripción en **inglés** (“Invicta Diver Meridian Men's Watch - 46mm. Gold, Steel”). La descripción del JSON-LD `Product` repite ese texto en inglés.
→ Usar la misma plantilla que el resto de fichas: “El Invicta Diver Meridian 69237 es un reloj para caballero de 46 mm…”.

### 🟠 Media

**3. Títulos demasiado largos (> 60 caracteres, Google los corta)**

| Página | Largo | Sugerencia |
|---|---|---|
| `/marcas.html` | 89 | `Marcas de relojes originales | Tomcat Store HN` |
| `/` | 69 | `Relojes originales con envío gratis en Honduras | Tomcat Store` |
| Techno Marine Coral Legacy TM-416058 | 67 | |
| Invicta Objet d'Art Excelsior 49501 | 66 | |
| Pagani Design YS-027R / YS-027S Land Dweller | 65 | |
| Invicta Mini Angel Anillo 50640, Estuche viajero | 62 | |
| Batman DG5833GMT, PD-1664R Daytona, Speedway Vantage | 61 | |

→ En fichas, el precio ocupa ~15 caracteres del título. Opción: `{Marca} {Modelo} original en Honduras | Tomcat Store` y dejar el precio para la descripción (Google ya lo muestra desde el JSON-LD).

**4. Meta descripciones demasiado largas (> 160 caracteres)**
- **17 de 21 fichas** tienen entre 208 y 261 caracteres.
- Portada 167, catálogo 186.

→ Recortar a ~150. Poner lo que vende primero: modelo + “original” + “envío gratis” + “pago contra entrega”.

**5. Dos H1 en la misma página**
- Portada: “Relojes originales con envío gratis a todo Honduras” + “Regala tiempo” (bloque de Navidad, clase `temp__t`).
- Ofertas: “Ofertas especiales” + “Navidad: ofertas especiales”.

→ Cambiar el H1 del bloque de temporada (Navidad) a `<h2>`.

**6. Velocidad móvil (LCP 3.2–3.9 s; meta: < 2.5 s)**
- **CSS que bloquea el renderizado** (~2 s estimados): `estilos.css` y la hoja de Google Fonts (Inter + Montserrat, 7 pesos). → Usar solo 2–3 pesos, `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`, o auto-alojar las fuentes.
- **Miniaturas sobredimensionadas** (~520–650 KB ahorrables por página): las miniaturas de 64×64 px cargan `esfera-640.jpg` (60 KB c/u) y las de la galería cargan `1-480.jpg`. → Generar versiones `-128.webp` para miniaturas, o usar `srcset`/`sizes`.
- **JPG en lugar de WebP** en el HTML inicial: el sitio ya tiene `.webp` (los inyecta JS), pero el HTML usa `.jpg`. → Usar `<picture>` con WebP en el HTML.
- **Portada con 1,729 elementos DOM** y 280 ms de bloqueo del hilo principal. → Mostrar menos productos en portada o cargar el resto al hacer scroll.
- **Catálogo:** la imagen principal (LCP) tiene `loading="lazy"`. → Quitar `lazy` a las primeras 2–4 tarjetas y ponerles `fetchpriority="high"`.
- **Caché de 1 día** en CSS/JS/imágenes. Como los archivos ya llevan versión (`?v=mx1b5jfo`), se puede poner `Cache-Control: max-age=31536000, immutable` en `.htaccess` de Hostinger.

### 🟡 Baja

**7. `www` y `/index.html` sirven la misma página sin redirigir**
`https://www.tomcatstorehn.com/` y `/index.html` responden 200 con el mismo contenido que `/`. El canonical apunta bien a `https://tomcatstorehn.com/`, así que Google lo resuelve, pero es mejor una redirección 301 en `.htaccess`:

```apache
RewriteEngine On
RewriteCond %{HTTP_HOST} ^www\.tomcatstorehn\.com$ [NC]
RewriteRule ^(.*)$ https://tomcatstorehn.com/$1 [R=301,L]
RewriteCond %{THE_REQUEST} \s/index\.html[\s?] [NC]
RewriteRule ^index\.html$ https://tomcatstorehn.com/ [R=301,L]
```

También: los enlaces internos apuntan a `/index.html` (35 páginas lo enlazan). Cambiarlos a `/`.

**8. Contraste de texto**
Texto gris `#8a93aa` sobre blanco (precios tachados `<s>` y textos pequeños) tiene contraste 3.07:1 (mínimo 4.5:1). → Oscurecer a `#5f6880` o similar.

**9. Datos estructurados de producto: campos recomendados que faltan**
El `Product` es válido, pero para resultados enriquecidos de Google Shopping/Merchant conviene agregar en `offers`:
- `shippingDetails` (envío gratis a Honduras, `shippingRate` 0 HNL)
- `hasMerchantReturnPolicy`
- `priceValidUntil` (en productos en oferta)

Las páginas `ofertas.html` y `marcas.html` no tienen JSON-LD; se les puede poner un `ItemList` igual que en `catalogo.html`.

**10. Texto de enlace genérico**
“Más información” en la portada (enlace a `/informacion.html`). → “Cómo comprar, pagos y envíos”.

---

## Lo que ya está bien ✅

- 0 páginas rotas, 0 imágenes rotas, 0 páginas huérfanas, 0 redirecciones en cadena.
- Todas las páginas a profundidad 1 (máximo recomendado: 4).
- Respuesta del servidor rápida (~50 ms por página tras la primera).
- Canonical correcto en todas, incluidas las variantes `?marca=` y `?cat=`.
- `robots.txt` y `sitemap.xml` correctos; todas las URLs del sitemap responden 200.
- Ninguna página con contenido escaso (mínimo 320 palabras; umbral 150).
- Todas las imágenes tienen atributo `alt` (las de `alt=""` son miniaturas decorativas, lo cual es correcto), `width`/`height` declarados y CLS = 0.
- Open Graph completo, `lang="es-HN"`, viewport móvil, JSON-LD `Store` en portada con teléfono y ciudad.

---

## Próximos pasos sugeridos

1. Corregir los puntos 1, 2 y 5 (rápido, impacto directo en indexación).
2. Acortar títulos y descripciones (puntos 3 y 4) — idealmente en la plantilla que genera las fichas, para que aplique a productos nuevos.
3. Agregar el `.htaccess` de los puntos 6 y 7 (caché + redirecciones).
4. Optimizar miniaturas y fuentes (punto 6).
5. Para la parte de **palabras clave y competencia** (qué busca la gente en Honduras: “relojes Invicta Honduras”, “reloj original San Pedro Sula”…), conseguir una API key de DataForSEO y usar open-seo (versión hospedada en openseo.so o self-hosted con Docker).

Para repetir la auditoría técnica: ver `seo/auditoria-sitio.js`.
