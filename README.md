# Guayaquil.app

Agenda web en Next.js con Supabase y dos actualizaciones diarias en Vercel. Los horarios de las funciones usan America/Guayaquil. Las columnas start_at y end_at guardan hora local sin desplazamiento. La app móvil queda en pausa.

## Desarrollo

Usa Node de .nvmrc con Bun. Ejecuta `bun install --frozen-lockfile`, copia los nombres de .env.example en .env.local y configura la URL y clave pública de Supabase. Luego ejecuta `bun run dev`. Para verificar una versión usa `bun test`, `bun run lint`, `bun run build` y `bun run start`. El build lee las fichas vigentes para la portada, la agenda, las páginas de descubrimiento y el sitemap.

## Importación

Aplica las migraciones en orden sobre la base que contiene public.events. Al configurar o rotar el acceso, genera un token aleatorio de al menos 32 bytes y guarda solo su hash en agenda_private.writer. Ejecuta esta sentencia con un parámetro privado en una sesión administrativa.

```sql
insert into agenda_private.writer (singleton,digest)
values (true,sha256(convert_to($1,'UTF8')))
on conflict (singleton) do update set digest=excluded.digest;
```

Configura AGENDA_WRITE_TOKEN con el token original y CRON_SECRET con un secreto diferente. Ambos son exclusivos del servidor. El cliente de lectura no envía el token. Los visitantes pueden leer las fichas vigentes y el archivo. Las políticas permiten al importador insertar y actualizar fichas y registrar ejecuciones. No se conceden permisos para borrar eventos.

- `bun run scrap:ts --dry-run` contrasta TicketShow y Supabase sin escribir. `bun run scrap:ts` y `bun run scrap:m2g` actualizan cada fuente.
- Vercel llama a GET /api/events/cron a la 01h00 y 13h00 de Ecuador con autorización Bearer. El proceso ejecuta Meet2Go y TicketShow, después Ticket Éxito, Smarticket, BuenPlan y One More Ticket. Los fallos de una fuente no borran las demás.
- GET /api/events/health publica conteos y tiempos por fuente. Devuelve 503 si falla una importación o si el último registro supera 14 horas. El cron devuelve 502 y emite un error de servidor en caso de fallo parcial. Las métricas completas se guardan en public.agenda_runs.
- En /events se pueden compartir los parámetros tab, q, categoria, precio y zona. Se mantienen los enlaces históricos por fragmento y la redirección /event/[slug]. Clasificación y recomendaciones están en src/app/events/discover.ts y src/app/page.tsx.

## Medición

En producción GA4 recibe agenda_filter, search_no_results, agenda_share, ticket_click y ad_slot_visible. Los eventos de filtros registran categorías y conteos. No incluyen el texto de la consulta como parámetro de evento. La visibilidad de un espacio cargado al 50 % es una señal de interfaz. Para ingresos, impresiones y RPM usa los datos de AdSense.

El comando local `bun run report:ads 2026-12-11` usa ADSENSE_REPORT_TOKEN, un token OAuth temporal con permiso adsense.readonly. Consulta solo guayaquil.app en USD mediante [la API de informes de Google](https://developers.google.com/adsense/management/reference/rest/v2/accounts.reports/generate). Compara siete días completos a cada lado del lanzamiento, omite el día de publicación y marca períodos pendientes. El token no se requiere en Vercel.

## Planes y próximas entregas

La [hoja de ruta](docs/proximos-pasos.md) detalla las pruebas de las ocho funciones públicas y el diseño pendiente del portal de organizadores, el panel de revisión y los reportes. El botón de corrección actual abre un borrador de correo.

- La migración `20261211231000_planes.sql` agrega `visible_until`, métricas privadas y suscripciones protegidas por RLS. Cuando inicio y cierre son idénticos, la ficha se mantiene hasta el final del día de Ecuador. Los calendarios personales omiten la hora final desconocida.
- La agenda admite también `vista=calendario`, `vista=mapa`, `dia=AAAA-MM-DD`, `franja=manana|tarde|noche` y `pagina` para el archivo. La ficha acepta `funcion` en hora local. El filtro de precios compara tarifas base sin requisitos. Las tarifas especiales quedan visibles con sus condiciones.
- `bun run scrap:m2g --dry-run` y `bun run scrap:ts --dry-run` hacen lecturas. TicketShow usa tres trabajadores, 35 segundos por consulta, un reintento y un presupuesto de 105 segundos. Los detalles con error mantienen la versión anterior. Revisar `pending` en `agenda_runs` y los registros del cron si hay fallos. El resumen público distingue `failed`, `missing_prices` y `quality_warnings`. Una advertencia de precio requiere contraste editorial y no invalida la sincronización.
- Las cuatro fuentes adicionales se descargan en paralelo y se guardan en orden para evitar duplicados. La programación comunitaria se revisa a mano. Antes de ejecutar `bun run src/scripts/community.ts`, validar los horarios en la [agenda del Municipio](https://guayaquil.gob.ec/guayaquil-agenda-navidena-gratuita-desfiles-conciertos-ferias/) y el importe vigente en [Running Ecuador](https://runningecuador.com/carreras/the_last_of_the_year_sexta_edicion_2026/). Mantener identificadores estables, revisar los dominios permitidos y retirar del lote entradas que ya no se estén verificando. El comando hace upsert de las actividades vigentes de esa selección. Revalidar las páginas tras guardar.
- Revisar nombres de recintos en `discover.ts`, coordenadas aproximadas en `venues.ts` y textos de apoyo en `editorial.ts`. Las ubicaciones sin punto comprobado quedan en la lista. Las coordenadas del visitante se usan solo para calcular distancias en el navegador. La base cartográfica tiene atribución de OpenStreetMap.

## Notificaciones web

Generar una sola pareja VAPID por entorno con `generateVAPIDKeys` de `web-push`. Guardar la parte pública en `NEXT_PUBLIC_VAPID_PUBLIC_KEY` antes de compilar y la privada en `VAPID_PRIVATE_KEY` solo en el servidor. Mantener el par entre despliegues. Rotarlo obliga a renovar las suscripciones de los navegadores. No publicar claves privadas ni los registros de suscripción.

Los favoritos son locales. Tras el permiso explícito, el navegador registra `/push.js` y envía su suscripción a `/api/events/alerts`. POST crea o renueva las preferencias y toma la cartelera como punto de partida. PATCH actualiza los favoritos. DELETE elimina el registro. El navegador conserva el identificador secreto y la base su hash. La baja también desuscribe el navegador. El servidor elimina los destinos caducados al recibir 404 o 410.

El cron compara la cartelera solo después de una sincronización completa. Los avisos de favoritos cubren horarios, reprogramaciones, precios publicados, venta y agotamiento. Los nuevos conciertos y preventas generales requieren una selección adicional. El registro `agenda_alerts` muestra entregas aceptadas y fallos. La aceptación del proveedor no demuestra que el dispositivo haya mostrado el aviso. Para probarlo usar una suscripción propia en un entorno aislado, cambiar una función, ejecutar dos veces y verificar un solo aviso y la baja. No disparar el cron de producción para una prueba de entrega.

Las acciones de la interfaz usan `plan_save`, `plan_remove`, `saved_open`, `agenda_open`, `calendar_google`, `calendar_ics`, `share_whatsapp`, `share_copy`, `agenda_directions`, `alerts_on` y `alerts_off`. La analítica de clics no acredita ventas, mensajes enviados ni importaciones efectivas de calendario.

## Rendimiento de la agenda

- Next.js genera la portada y las páginas de eventos con una vigencia de cinco minutos. La lista de tarjetas públicas usa la etiqueta `agenda-cards-v1` y se invalida tras cada sincronización con resultados. El sitemap solo solicita los identificadores de las fichas vigentes. Las alertas leen la base directamente.
- `GET /api/events?tab=past&page=1&limit=12&view=cards` devuelve las tarjetas del archivo. Sin `view` conserva la respuesta completa. Vercel conserva el archivo público sin búsqueda durante cinco minutos y puede servir la versión previa hasta un minuto mientras lo actualiza. Las consultas con texto y las de próximos eventos no usan esta caché compartida.
- Para verificar la caché, hacer dos lecturas GET de la misma página del archivo y revisar `x-vercel-cache` y `age`. Probar también con `query` y confirmar `Cache-Control: private, no-store`. Vercel consume la cabecera específica de la CDN antes de enviar la respuesta al visitante.
- La negociación de imágenes ofrece AVIF y WebP según el navegador. Comparar el mismo ancho, calidad y URL con ambas cabeceras Accept. Separar el tiempo de la primera transformación de las lecturas desde caché. Las imágenes vectoriales conservan su formato.
- Los accesos secundarios de portada, cabecera y pie se preparan al recibir el foco o el puntero. La ruta principal de la agenda mantiene la precarga automática desde el inicio.

En producción, el evento de GA4 `web_vital` recoge `metric_name` (LCP, INP, CLS, FCP o TTFB), `metric_value`, `metric_unit`, `metric_rating` y `navigation_type`. CLS se expresa como puntuación y las demás medidas en milisegundos. La URL del evento excluye filtros y fragmentos. Para verificarlo localmente, compilar con `VERCEL_ENV=production bun run build`, ejecutar `bun run start` e inspeccionar la cola `dataLayer` tras interactuar y cambiar de pestaña. En GA4 se puede comprobar el evento en Tiempo real y registrar los parámetros como definiciones personalizadas para informes. Para interpretar el rendimiento real, comparar el percentil 75 por métrica, dispositivo y página usando datos de visitantes.

## Rastreo de la agenda

La dirección canónica es `https://www.guayaquil.app/sitemap.xml`. Se regenera cada cinco minutos y tras la sincronización. Se omite `lastmod` porque la base registra la hora de consulta de la fuente, que puede seguir mostrando el mismo contenido. Verificar la lectura en la propiedad de dominio de Search Console después de cambios importantes.

El campo de información recoge el crédito público del organizador y cada localidad puede incluir su propia fecha de venta (`validFrom`). La importación conserva la hora de Ecuador para Meet2Go y la zona explícita para Ticket Éxito y Smarticket. En `src/app/events/event-seo.ts` se mantienen los repartos corroborados por ficha. Al reutilizar un slug, revisar el reparto y el tipo de organizador. Las fichas de canje, las que carecen de tarifa confirmada y las reprogramadas sin nueva fecha omiten las ofertas. El archivo mantiene sus fichas accesibles, fuera del sitemap de próximos eventos.

Probar con `bun test tests/seo.test.js` y verificar en las fichas que los créditos visibles coincidan con el JSON-LD. Las redirecciones permanentes en `next.config.mjs` requieren un destino equivalente confirmado. Las rutas inexistentes sin sustituto conservan el 404.
