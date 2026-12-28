# Guayaquil.app

Agenda web en Next.js con Supabase y dos actualizaciones diarias en Vercel. Los horarios de las funciones usan America/Guayaquil. Las columnas start_at y end_at guardan hora local sin desplazamiento. Consulta la [guía de activación y pruebas](docs/descubrir.md) para descubrir planes, configurar la cartelera, moderar propuestas y usar la app Expo.

## Desarrollo

Usa Node de .nvmrc con Bun. Ejecuta `bun install --frozen-lockfile`, copia los nombres de .env.example en .env.local y configura la URL y clave pública de Supabase. Luego ejecuta `bun run dev` con Turbopack. Si el proceso local de PostCSS falla, `bun run dev:webpack` mantiene el modo anterior de desarrollo. La compilación de producción sigue usando Webpack. Para verificar una versión usa `bun test`, `bun run lint`, `bun run build` y `bun run start`. El build lee las fichas vigentes para la portada, la agenda, las páginas de descubrimiento y el sitemap.

## Publicar mi evento

En `/publicar` el organizador crea su cuenta con Google o con correo y contraseña. Cada cuenta administra únicamente sus propios eventos. El nombre basta para guardar un borrador. Al enviar a revisión se requieren también organizador, categoría, descripción, inicio y lugar. El precio se indica en USD. Cero significa entrada libre y un campo vacío deja el valor por confirmar. Los enlaces siguen la lista de fuentes HTTPS admitidas en `src/app/events/sanitize.ts`.

1. Aplica `supabase/migrations/20261212033000_organizers.sql` después de las migraciones de agenda. La migración crea el bucket privado `agenda-afiches` y los permisos. Comprueba que el token del servidor coincide con el hash de `agenda_private.writer` que se describe abajo.
2. Activa el proveedor de correo y el registro en Supabase Auth. Fija el mínimo de contraseña en 10 caracteres y configura el envío de códigos con el [hook de correo](docs/descubrir.md). La sesión se guarda en cookies HttpOnly.
3. Aplica las migraciones de tickets y ciudad antes de estrenar el portal. Confirma el buzón con un código en `/cuenta`. La confirmación automática de una cuenta antigua no sustituye esta comprobación. Se puede recuperar la contraseña desde el acceso.
4. Habilita el protocolo S3 de Supabase Storage. Usa la URL del proyecto, la clave pública `anon` en formato JWT y la región de su bucket en `SUPABASE_S3_REGION` (Guayaquil usa `us-west-1`). La [autenticación S3 con sesión](https://supabase.com/docs/guides/storage/s3/authentication) conserva las políticas por fila. Las credenciales administrativas no se usan en la aplicación.

Las funciones de escritura requieren tanto el token privado como la sesión. La base verifica la sesión y la titularidad, reserva las claves de imágenes y controla las versiones. Cada cuenta puede reservar 40 imágenes en una hora. Si ya tiene 20 eventos actualizados en la última hora, se pausa la creación de otros. Cada evento admite cinco fotos JPG, PNG o WebP estáticas de hasta 4 MiB, 160 píxeles de lado mínimo y 25 megapíxeles. El servidor vuelve a codificarlas en WebP sin metadatos con hasta 1800 píxeles de lado mayor. La primera es la portada.

El borrador vive en `agenda_private.organizer_events`. Enviar a revisión crea una propuesta privada. La aprobación de un editor distinto inserta o actualiza la ficha con prefijo `org-` en `public.events` dentro de la misma transacción. Despublicar la marca inactiva y conserva el borrador, la URL y sus fotos. Quitar una imagen y guardar revoca su acceso público y solicita el borrado en S3. Al abrir el panel o guardar se reintentan los borrados fallidos y se recogen subidas sin asociar de esa cuenta con más de 24 horas de antigüedad.

Para probar el aislamiento usa `tests/organizers.sql` exclusivamente sobre una copia de prueba con el esquema instalado. El ensayo crea identidades de prueba y revierte la transacción al terminar. Comprueba en dos navegadores que al publicar, editar y retirar cambian la lista, la ficha, el sitemap y las fotos, y que el segundo usuario solo ve su propio panel.

### Acceso con Google

El formulario de `/login`, `/publicar` y `/tickets/revision` usa [Google con Supabase Auth](https://supabase.com/docs/guides/auth/social-sign-in/auth-google). El servidor intercambia el código con PKCE y conserva la misma sesión HttpOnly que el acceso con contraseña. Se mantienen los permisos del equipo y la confirmación adicional en `/cuenta` para enviar propuestas a revisión.

1. En Google Auth Platform configura un cliente web con el origen `https://www.guayaquil.app` y la redirección `https://<proyecto>.supabase.co/auth/v1/callback`. Usa solo los permisos básicos de identidad, correo y perfil.
2. Guarda el ID y el secreto en el proveedor Google de Supabase Auth. No hacen falta credenciales de Google en Next.js ni en Vercel.
3. En Supabase Auth configura `https://www.guayaquil.app` como URL del sitio y permite las rutas exactas `https://www.guayaquil.app/api/organizador/google` y `http://localhost:3000/api/organizador/google`. El servidor solo inicia el flujo desde esos orígenes.
4. Ejecuta `bun test tests/google-auth.test.js`. Para probar en el navegador, entra en `/login?volver=negocios`, cancela una vez y vuelve a intentarlo. Tras iniciar sesión se abre el editor de negocios. Comprueba en `/publicar` que puedes cerrar la sesión.

## Tickets de particulares

En `/tickets/vender` puedes enviar un anuncio sin crear una cuenta. El formulario toma las funciones futuras de la agenda, admite entre 1 y 20 tickets y guarda el precio unitario en centavos de dólar. El nombre y el celular de Ecuador quedan en la bandeja privada del equipo. El formulario no admite fotos, archivos ni códigos QR. Una solicitud de venta queda pendiente hasta que el equipo la apruebe.

Para habilitar la sección aplica `supabase/migrations/20261212050000_ticket_market.sql` después de la migración de organizadores. Se reutilizan Supabase Auth, el token de escritura y la clave pública de la agenda. En una sesión administrativa concede acceso con el UUID de una cuenta del equipo cuya identidad hayas comprobado. Reemplaza el parámetro por el UUID correspondiente.

```sql
insert into agenda_private.ticket_team(user_id) values ($1::uuid);
```

Para revocar ese acceso ejecuta `delete from agenda_private.ticket_team where user_id = $1::uuid`. La bandeja comprueba el permiso en cada petición.

1. Entra a `/tickets/revision` con la cuenta autorizada. En **Por revisar**, contacta al vendedor, verifica que se permita la transferencia y comprueba que la localidad solo contenga datos aptos para publicar. Aprueba o rechaza el anuncio.
2. Los anuncios aprobados aparecen en `/tickets`. **Me interesa** envía la consulta al equipo y entrega una referencia al comprador. Las consultas no reservan unidades. El equipo abre WhatsApp desde la bandeja y coordina la venta de forma manual. El sitio no envía mensajes ni procesa pagos.
3. En **Consultas**, marca cada conversación atendida. En **Publicados**, registra la cantidad vendida o retira el anuncio. La última venta lo saca del listado. Las funciones vencidas, reprogramadas o retiradas se ocultan automáticamente. La referencia sirve para localizar una solicitud. Confirma cualquier cambio con el titular antes de actuar.

Para verificar los permisos, las consultas y la venta parcial, ejecuta `tests/tickets.sql` solo sobre una base de prueba migrada. La transacción se revierte al terminar. Las validaciones de los formularios se prueban con `bun test tests/tickets.test.js`.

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
- En `/eventos` se pueden compartir los parámetros tab, q, categoria, precio y zona. Se mantienen los enlaces históricos por fragmento y la redirección /event/[slug]. Clasificación y recomendaciones están en src/app/events/discover.ts y src/app/page.tsx.

## Medición

En producción GA4 recibe agenda_filter, search_no_results, agenda_share, ticket_click y ad_slot_visible. Los eventos de filtros registran categorías y conteos. No incluyen el texto de la consulta como parámetro de evento. La visibilidad de un espacio cargado al 50 % es una señal de interfaz. Para ingresos, impresiones y RPM usa los datos de AdSense.

El comando local `bun run report:ads 2026-12-11` usa ADSENSE_REPORT_TOKEN, un token OAuth temporal con permiso adsense.readonly. Consulta solo guayaquil.app en USD mediante [la API de informes de Google](https://developers.google.com/adsense/management/reference/rest/v2/accounts.reports/generate). Compara siete días completos a cada lado del lanzamiento, omite el día de publicación y marca períodos pendientes. El token no se requiere en Vercel.

## Planes y próximas entregas

La [hoja de ruta](docs/proximos-pasos.md) detalla las pruebas de las ocho funciones públicas y las ampliaciones pendientes del portal de organizadores, el panel de revisión y los reportes. El botón de corrección actual abre un borrador de correo.

- La migración `20261211231000_planes.sql` agrega `visible_until`, métricas privadas y suscripciones protegidas por RLS. Cuando inicio y cierre son idénticos, la ficha se mantiene hasta el final del día de Ecuador. Los calendarios personales omiten la hora final desconocida.
- La agenda admite también `vista=calendario`, `vista=mapa`, `dia=AAAA-MM-DD`, `franja=manana|tarde|noche` y `pagina` para el archivo. La ficha acepta `funcion` en hora local. El filtro de precios compara tarifas base sin requisitos. Las tarifas especiales quedan visibles con sus condiciones.
- `bun run scrap:m2g --dry-run` y `bun run scrap:ts --dry-run` hacen lecturas. TicketShow usa tres trabajadores, 35 segundos por consulta, un reintento y un presupuesto de 105 segundos. Los detalles con error mantienen la versión anterior. Revisar `pending` en `agenda_runs` y los registros del cron si hay fallos. El resumen público distingue `failed`, `missing_prices` y `quality_warnings`. Una advertencia de precio requiere contraste editorial y no invalida la sincronización.
- Las cuatro fuentes adicionales se descargan en paralelo y se guardan en orden para evitar duplicados. La programación comunitaria se revisa a mano. Antes de ejecutar `bun run src/scripts/community.ts`, validar los horarios en la [agenda del Municipio](https://guayaquil.gob.ec/guayaquil-agenda-navidena-gratuita-desfiles-conciertos-ferias/) y el importe vigente en [Running Ecuador](https://runningecuador.com/carreras/the_last_of_the_year_sexta_edicion_2026/). Mantener identificadores estables, revisar los dominios permitidos y retirar del lote entradas que ya no se estén verificando. El comando hace upsert de las actividades vigentes de esa selección. Revalidar las páginas tras guardar.
- Revisar nombres de recintos en `discover.ts`, coordenadas aproximadas en `venues.ts` y textos de apoyo en `editorial.ts`. Las ubicaciones sin punto comprobado quedan en la lista. Las coordenadas del visitante se usan solo para calcular distancias en el navegador. La base cartográfica tiene atribución de OpenStreetMap.

## Notificaciones web

Generar una sola pareja VAPID por entorno con `generateVAPIDKeys` de `web-push`. Guardar la parte pública en `NEXT_PUBLIC_VAPID_PUBLIC_KEY` antes de compilar y la privada en `VAPID_PRIVATE_KEY` solo en el servidor. Mantener el par entre despliegues. Rotarlo obliga a renovar las suscripciones de los navegadores. No publicar claves privadas ni los registros de suscripción.

Los invitados guardan sus favoritos en el navegador. Con sesión, los nuevos favoritos y seguimientos se sincronizan por cuenta. Tras el permiso explícito, el navegador registra `/push.js` y envía su suscripción a `/api/events/alerts`. POST crea o renueva las preferencias y toma la cartelera como punto de partida. PATCH actualiza los favoritos. DELETE elimina el registro. El navegador conserva el identificador secreto y la base su hash. La baja también desuscribe el navegador. El servidor elimina los destinos caducados al recibir 404 o 410.

El cron de eventos compara la agenda solo después de una sincronización completa. Los avisos de favoritos cubren horarios, reprogramaciones, precios publicados, venta y agotamiento. Los nuevos conciertos y preventas generales requieren una selección adicional. El registro `agenda_alerts` muestra entregas aceptadas y fallos. La aceptación del proveedor no demuestra que el dispositivo haya mostrado el aviso. Para probarlo usar una suscripción propia en un entorno aislado, cambiar una función, ejecutar dos veces y verificar un solo aviso y la baja. No disparar el cron de producción para una prueba de entrega.

Tras actualizar la cartelera, el cron de `/api/cine` revisa las preventas y estrenos de películas guardadas independientemente de la agenda. El resumen de cines favoritos requiere activar la opción en Mis planes. Se envía los jueves después de las 10 de Guayaquil si quedan funciones. Las marcas de entrega y la preferencia se guardan en `agenda_push.snapshot` bajo `$cine` y `$cinemaWeek`. El campo `channel` de `agenda_alerts` distingue ambas entregas.

Las acciones de la interfaz usan `cine_alert_settings`, `plan_save`, `plan_remove`, `saved_open`, `agenda_open`, `calendar_google`, `calendar_ics`, `share_whatsapp`, `share_copy`, `agenda_directions`, `alerts_on` y `alerts_off`. La analítica de clics no acredita ventas, mensajes enviados ni importaciones efectivas de calendario.

## Rendimiento de la agenda

- Next.js genera la portada y las páginas de eventos con una vigencia de cinco minutos. La lista de tarjetas públicas usa la etiqueta `agenda-cards-v2` y se invalida tras cada sincronización con resultados. El sitemap solo solicita los identificadores de las fichas vigentes. Las alertas leen la base directamente.
- `GET /api/events?tab=past&page=1&limit=12&view=cards` devuelve las tarjetas del archivo. Sin `view` conserva la respuesta completa. Vercel conserva las páginas del archivo sin búsqueda ni fichas de organizadores durante cinco minutos y puede servir la versión previa hasta un minuto mientras lo actualiza. Las consultas con texto y las de próximos eventos no usan esta caché compartida.
- Para verificar la caché, hacer dos lecturas GET de la misma página del archivo y revisar `x-vercel-cache` y `age`. Probar también con `query` y confirmar `Cache-Control: private, no-store`. Vercel consume la cabecera específica de la CDN antes de enviar la respuesta al visitante.
- La negociación de imágenes ofrece AVIF y WebP según el navegador. Comparar el mismo ancho, calidad y URL con ambas cabeceras Accept. Separar el tiempo de la primera transformación de las lecturas desde caché. Las imágenes vectoriales conservan su formato.
- Los accesos secundarios de portada, cabecera y pie se preparan al recibir el foco o el puntero. La ruta principal de la agenda mantiene la precarga automática desde el inicio.

En producción, el evento de GA4 `web_vital` recoge `metric_name` (LCP, INP, CLS, FCP o TTFB), `metric_value`, `metric_unit`, `metric_rating` y `navigation_type`. CLS se expresa como puntuación y las demás medidas en milisegundos. La URL del evento excluye filtros y fragmentos. Para verificarlo localmente, compilar con `VERCEL_ENV=production bun run build`, ejecutar `bun run start` e inspeccionar la cola `dataLayer` tras interactuar y cambiar de pestaña. En GA4 se puede comprobar el evento en Tiempo real y registrar los parámetros como definiciones personalizadas para informes. Para interpretar el rendimiento real, comparar el percentil 75 por métrica, dispositivo y página usando datos de visitantes.

En la portada, GA4 identifica la campaña de EcuadorAPI cuando recibe exactamente una vez cada etiqueta de la campaña `cedulas_202612`, con fuente `ecuadorapi.com`, medio `display` y contenido `banner` o `modal`. La configuración inicial envía estos valores por separado. La URL y la referencia siguen sin incluir búsquedas ni fragmentos. Prueba los casos permitidos y descartados con `bun test tests/google-analytics.test.js`.

## Direcciones públicas y enlaces históricos

Aplica `supabase/migrations/20261215170000_public_paths.sql` después de las migraciones de comunidad y servicios y antes de desplegar la web. La migración asigna rutas a las fichas existentes en una transacción. El servidor usa el mismo `AGENDA_WRITE_TOKEN` que el directorio y la cartelera. Publica la app móvil después de la web.

- `events.slug` sigue identificando la fuente, los favoritos, las alertas, las entradas y los planes. Comparte la ruta que devuelve `events.public_path` mediante `eventPath`. El cliente anterior y los afiches impresos siguen abriendo `/events/{slug}` o `/event/{slug}`.
- La agenda usa `/eventos`. Cada ficha se publica en `/eventos/{nombre}` o `/futbol/{partido}`. Los estadios y las rutas históricas de November Fest y La Reina del Flow quedan reservados. Las coincidencias entre boleterías requieren título, lugar, hora y funciones iguales. Una compra conserva el destino de su boletería.
- Al publicar se reserva el nombre en `agenda_private.public_routes`. Ante una coincidencia se intenta añadir el lugar, la fecha y finalmente un número. Cambiar el título, reprogramar o retirar una ficha conserva su dirección. Evita borrar las reservas al retirar contenido.
- `/lugares`, `/restaurantes` y `/huecas` contienen las fichas editoriales. Los negocios registrados aparecen en `/negocios/{nombre}`. Cada publicación aprobada de empleo, ayuda o emprendimiento tiene una ruta propia en su sección. Los enlaces por fragmento del directorio siguen disponibles.
- Los perfiles `/@nombre` llevan a la ficha pública del negocio o del organizador. Solo se enlazan entre sí los perfiles de la misma cuenta que hayan activado esa opción. Los QR anteriores de `/s/{uuid}` llevan a `/menu`, `/reservas` o `/organizadores` mientras el servicio esté vigente. Se conserva su exclusión del índice y del sitemap.
- Las películas en cartelera obtienen una ruta en `/cine/{titulo}`. La consulta anterior `/cine?pelicula=…` conserva sala, cadena y hora. Cuando la película sale de cartelera, su ruta sigue permitiendo buscar otras funciones.

Para comprobar la actualización, ejecuta `bun test tests/urls.test.js` y `tests/public-paths.sql` en una copia local del esquema. Revisa que un enlace histórico responda con 308 y que el destino coincida con la dirección canónica, sin perder `?funcion=`. Comprueba también las fichas sin publicar, que deben seguir ocultas.

## Rastreo de la agenda

La dirección canónica es `https://www.guayaquil.app/sitemap.xml`. Se regenera cada cinco minutos y tras la sincronización. Se omite `lastmod` porque la base registra la hora de consulta de la fuente, que puede seguir mostrando el mismo contenido. Verificar la lectura en la propiedad de dominio de Search Console después de cambios importantes.

El campo de información recoge el crédito público del organizador y cada localidad puede incluir su propia fecha de venta (`validFrom`). La importación conserva la hora de Ecuador para Meet2Go y la zona explícita para Ticket Éxito y Smarticket. En `src/app/events/event-seo.ts` se mantienen los repartos corroborados por ficha. Al reutilizar un slug, revisar el reparto y el tipo de organizador. Las fichas de canje, las que carecen de tarifa confirmada y las reprogramadas sin nueva fecha omiten las ofertas. El archivo mantiene sus fichas accesibles, fuera del sitemap de próximos eventos.

La ficha muestra el crédito aunque falte el enlace. El JSON-LD incluye `organizer` solo con una URL verificada. Para añadir un organizador a `organizerUrls` en `src/app/events/event-seo.ts`, comprobar la fuente y el nombre acreditado y usar su sitio oficial o su perfil público. En Meet2Go consultar `organizer.slug` en la fuente. La página de compra corresponde a `offers.url`.

Probar con `bun test tests/seo.test.js` y verificar en las fichas que los créditos visibles coincidan con el JSON-LD. Las redirecciones permanentes en `next.config.mjs` requieren un destino equivalente confirmado. Las rutas inexistentes sin sustituto conservan el 404.

### Cuentas, origen y favoritos

Antes de publicar esta versión aplica `supabase/migrations/20261226180000_account_plans.sql` después de las migraciones de cuentas, ciudad y campañas. Reutiliza Supabase Auth y `AGENDA_WRITE_TOKEN` del servidor. Las tablas son privadas y las funciones de planes validan la sesión y el permiso del servidor. No suministres el token editorial a una versión de prueba pública.

- En `/mis-planes` se puede entrar, crear una cuenta e importar los favoritos de invitado de ese navegador. La lista local solo se limpia después de confirmar la importación. Se guardan hasta 500 referencias por cuenta. Las operaciones añaden o quitan referencias sin reemplazar la lista completa. Para actualizar la lista en otro dispositivo vuelve a la pestaña o usa Actualizar.
- El formulario de registro ofrece compartir la fuente, el medio, la campaña y la primera página pública de la pestaña. Las etiquetas válidas tienen prioridad sobre el sitio de referencia. La sesión de medición termina después de 30 minutos sin navegar. La fuente desconocida queda sin atribuir. No se reconstruye el origen de cuentas anteriores.
- El permiso opcional en Mis planes permite al equipo consultar los favoritos actuales y las 30 acciones compartidas más recientes. Retirarlo elimina el origen, el historial y las marcas de conversión. Se conservan los favoritos privados. Do Not Track y Global Privacy Control desactivan la medición de nuevas acciones. El permiso de notificaciones se gestiona por navegador.
- La sección `/administracion?seccion=usuarios` requiere acceso editorial. La lista excluye al equipo, distingue confirmación en la web de acceso a la cuenta y muestra 25 registros por página. Las visitas son un contador anónimo por pestaña. Los registros incluyen cuentas nuevas desde la instalación, hasta 28 días. Los guardados y regresos solo se miden con permiso. El regreso requiere actividad posterior al día del primer guardado según la hora de Guayaquil.
- Para verificar las reglas, usa `bun test tests/account-plans.test.js` y ejecuta `tests/account-plans.sql` en una base de prueba aislada. Para probar el flujo completo, abre una guía con `?utm_source=ejemplo&utm_medium=display&utm_campaign=agenda`, guárdala como invitado y crea la cuenta desde Mis planes. Autoriza la medición, importa la guía y retírala desde un segundo navegador. Comprueba el resultado como editor y retira el permiso desde Mis planes.

### Administración y métricas del sitio

Aplica `supabase/migrations/20261212194500_editor_metrics.sql` después de la migración de ciudad. La ruta `/administracion?seccion=metricas` requiere una cuenta editorial confirmada. Los contadores de revisión de tickets también requieren pertenecer a `ticket_team`. La consulta es privada y no se guarda en caché.

En producción, `/api/metricas` acumula las vistas y acciones admitidas por `src/lib/city/metrics.ts` en el día local de Guayaquil. Los filtros y el CSV cubren hasta 28 días. Un clic hacia una boletería indica una salida del sitio. Los conteos no identifican visitantes únicos ni confirman compras.

La migración `20261215222000_campaign_metrics.sql` añade **Campañas UTM**. Los enlaces deben incluir `utm_source` y pueden incluir `utm_medium`, `utm_campaign`, `utm_content` y `utm_term`. Usa etiquetas públicas de hasta 64 caracteres que empiecen por una letra o número, sin datos personales. Se admiten espacios, puntos, guiones y guiones bajos. Se omiten las etiquetas con nueve dígitos consecutivos. Por ejemplo, `/?utm_source=ecuadorapi.com&utm_medium=display&utm_campaign=cedulas_202612&utm_content=banner` distingue el banner de `utm_content=modal`.

Los contadores propios admiten todas las fuentes válidas en las secciones de `sectionFor`. Se rechazan combinaciones con etiquetas repetidas. La última campaña se conserva en `sessionStorage` por pestaña durante 30 minutos de inactividad. Cambiar de etiquetas inicia una nueva visita. Recargar o visitar otra sección suma vistas. El servidor actualiza los totales generales y los de campaña en una transacción sin guardar sesiones, IP ni URL. Para acotar el número de combinaciones del endpoint público se admiten hasta 500 combinaciones nuevas por día local, manteniendo los conteos generales y de las combinaciones ya registradas.

El panel permite elegir hoy, 7 o 28 días, filtrar por fuente y descargar el detalle diario por combinación. Las fichas vistas se incluyen en las vistas. Guardados cuenta acciones de guardar y boleterías suma clics de eventos y cine. Para verificar, ejecutar `bun test tests/campaign.test.js tests/metrics.test.js` y `tests/metrics.sql` en una base aislada con las migraciones aplicadas.

El resumen y la sección de métricas incluyen enlaces directos a Google Analytics, Search Console y AdSense. Cada plataforma se abre en otra pestaña y gestiona sus propios permisos. El panel no consulta las API de Google ni envía los informes históricos al navegador.

## Cartelera semanal para locales

En `/negocios/cartelera` el organizador arma una muestra gratuita con una a cuatro funciones futuras de un mismo lugar en siete días. El enlace compartido conserva la selección y el color. Si caducó una función se pide una nueva selección. El PDF enlaza a la boletería admitida o a la ficha del evento y a la agenda pública del lugar. Los USD 15 corresponden a la entrega digital, sin promoción ni renovación automática.

### Activación

1. Aplica `supabase/migrations/20261213230000_weekly_posters.sql` después de las migraciones de agenda, cuentas y ciudad. Reutiliza Supabase Auth, `AGENDA_WRITE_TOKEN`, la confirmación del correo y los permisos editoriales. Las tablas quedan en el esquema privado. En una base de prueba ya migrada, `psql -X -v ON_ERROR_STOP=1 -f tests/weekly.sql` comprueba permisos, monto, reintentos y correcciones dentro de una transacción que se revierte.
2. Configura una aplicación de [Botón de pago de PayPhone](https://docs.payphone.app/boton-de-pago) para el dominio exacto que servirá la compra. Define el retorno HTTPS en `/api/carteleras/retorno`. Verifica el dominio y la tienda antes de reutilizar credenciales de otro sitio. El proceso usa el formulario de tarjeta alojado por PayPhone. La aplicación mantiene las claves en el servidor y separa los pedidos de cualquier recarga de EcuadorAPI.
3. En el servidor, define `PAYPHONE_ORIGIN` con el origen registrado, por ejemplo `https://www.guayaquil.app` sin barra final. Configura `PAYPHONE_TOKEN`, `PAYPHONE_STORE_ID` y `PAYPHONE_TAX_CENTS`. Este último representa los centavos de impuesto ya incluidos en el total de 1500, según la configuración tributaria del comercio. No hay valor predeterminado. Sin estas variables o en otro dominio queda disponible la muestra con solicitud por correo.
4. Verifica con el entorno de prueba del comercio que la redirección abre el formulario y que se vuelve a Mis carteleras. Comprueba la descarga de la historia de 1080 × 1920 y del PDF, la corrección única, la cancelación y el reintento antes de habilitar los pagos reales.

El servidor compara la selección de la muestra con la agenda actual y fija el total. Un pedido pendiente reutiliza la referencia y el enlace de pago. Para entregar, el servidor comprueba la aprobación con `button/V2/Confirm` y contrasta importe, moneda, referencia e identificador. La URL de retorno por sí sola no habilita archivos. Si se interrumpe el regreso de PayPhone, entra inmediatamente a **Mis carteleras → Verificar pago**. Consulta los intentos con `Sale/client` y vuelve a confirmar. PayPhone indica una ventana de cinco minutos para confirmar tras el pago. El flujo depende del retorno o de esa verificación manual. Tras 15 minutos sin transacción registrada, verificar libera la selección para otro intento.

### Prueba comercial

En `/administracion?seccion=weekly` el equipo editorial puede revisar las muestras de lugares con varias funciones, copiar una propuesta y registrar por separado a quién se presentó. Nada se envía automáticamente. Los objetivos de 20 locales, 3 clientes y 2 clientes que repiten se comparan con los últimos 14 días. Se cuenta el primer registro por lugar y las compras aprobadas por cuenta. Los importes son brutos y el historial de pedidos del panel cubre 90 días. Las metas son hipótesis, sin atribución automática de las ventas a los contactos.

Para verificar el catálogo, las fechas, los archivos y el cliente HTTP de PayPhone con respuestas simuladas, ejecuta `bun test tests/weekly.test.js`. Las tipografías locales de `src/lib/weekly/fonts` incluyen las licencias OFL. La aplicación usa el motor nativo de resvg en Node para las imágenes y pdf-lib para el texto y los enlaces del PDF.

## Invitaciones y espacios de pago

En `/invitaciones` el visitante puede probar cinco diseños gratis. El plan Estándar cuesta USD 9,99 y el Premium USD 19,99 por invitación. La fecha y hora son de Guayaquil. Una invitación pagada se abre en `/i` con un identificador aleatorio en el fragmento del enlace. El anfitrión gestiona su visibilidad y sus respuestas en `/espacios#pedidos`. Cada navegador conserva un identificador por invitación. Los pases QR se registran una sola vez mediante la cámara o el código. Solo el titular puede consultar la lista y validar entradas. El anfitrión debe compartir el enlace únicamente con sus invitados.

El alta en `/publicar` y `/negocios` sigue siendo gratuita. Tras la aprobación, el titular puede comprar en `/espacios` una posición destacada en Descubrir por USD 10 para un evento o USD 15 para un local. Los locales también aparecen destacados en Dónde comer. El plazo empieza al confirmar el pago y dura 30 días para locales o hasta 7 días para eventos, con límite al inicio de la función. Los anuncios se muestran como publicidad en el orden sugerido.

Aplica `supabase/migrations/20261214010000_invites_spaces.sql` después de la migración de carteleras. Se reutilizan las cuatro variables de PayPhone y el dominio autorizado. Los nuevos importes incluyen el 15 % de IVA, calculado en centavos. Los pedidos usan referencias `gya-`, retorno explícito `/api/tienda/retorno` y cancelación en `/espacios?pago=cancelado#pedidos`. Las referencias `gye-` siguen reservadas para carteleras. El servidor verifica referencia, transacción, importe exacto, moneda, estado y tienda si PayPhone la devuelve antes de acreditar. Si se interrumpe la vuelta, usar **Verificar pago** de inmediato. El parámetro de la URL jamás acredita el pedido.

Prueba con `bun test tests/shop.test.js tests/weekly.test.js` y en una base local aislada con `psql -X -v ON_ERROR_STOP=1 -f tests/shop.sql`. Las simulaciones cubren los cuatro precios, permisos, doble confirmación, diseño reservado, activación y reingreso con QR. Para comprobar la integración bancaria completa hay que completar una compra autorizada y revisar el destino de la redirección y el pedido acreditado.

## Servicios locales

El catálogo público está en `/servicios`. El afiche individual usa el catálogo de funciones vigentes y entrega dos PNG con un QR hacia la ficha del evento. Cada combinación de función, datos y paleta tiene una referencia de contenido. El comprador recupera ambas descargas en `/espacios#pedidos`. La cartelera semanal mantiene su propia sección.

La migración `20261214030000_local_services.sql` requiere la de invitaciones. Mantiene los permisos privados y usa las mismas credenciales PayPhone y rutas de confirmación de la tienda. Los tres planes mensuales se renuevan con un pago manual. La acreditación es atómica, mantiene el identificador del QR y suma un mes al vencimiento cuando se renueva durante la última semana. Solo una ficha aprobada habilita los servicios de restaurante. Las páginas de los organizadores toman la agenda de su propia cuenta. Las estadísticas cuentan vistas y aperturas de eventos en los últimos 30 días.

Las reservas respetan la zona horaria de Guayaquil. El aforo se asigna por hora de inicio. Las solicitudes para el mismo local se serializan antes de comprobar plazas. El titular administra sus reservas en `/servicios/reservas`. Los clientes pueden cancelar desde el navegador de la reserva. El botón del menú prepara un pedido en WhatsApp que el cliente decide enviar.

Ejecuta `bun test` y, en una instancia PostgreSQL local con las migraciones aplicadas, `psql -X -v ON_ERROR_STOP=1 -f tests/services.sql`. La prueba de base de datos usa transacciones revertidas y datos ficticios.

## Patrocinios de 30 días

El anunciante elige el destino en Negocios y envía el texto. En Administración → Publicidad, aprobar la solicitud habilita el pago único en Mis solicitudes. Solo la confirmación de PayPhone publica el anuncio. El servidor fija USD 100,00 con USD 13,04 de IVA incluido. El pedido vinculado conserva la referencia y la vigencia. Para volver a anunciarse tras el vencimiento se envía otra solicitud.

Aplica `20261214181000_paid_sponsors.sql` después de los servicios locales. El retorno usa `/api/tienda/retorno`. La tarea protegida con `CRON_SECRET` consulta cada dos minutos los patrocinios pendientes de la última hora. Solo verifica operaciones ya iniciadas. Si no vuelve el navegador, se puede usar Verificar pago en Mis compras. Los enlaces pendientes sin transacción se liberan al verificar después de 15 minutos.

En una base de prueba con las migraciones instaladas, ejecuta `psql -X -v ON_ERROR_STOP=1 -f tests/sponsors.sql` y `bun test tests/shop.test.js`. El pago aprobado se simula sin cargos ni datos de titulares.

### Correo de aprobación y compra de publicidad

El formulario de `/publicidad` permite elegir el destino y preparar el texto antes de iniciar sesión. La migración `20261214183000_sponsor_approval_mail.sql` registra un aviso privado por cada patrocinio recién aprobado. La API intenta enviarlo en producción mediante Resend con la configuración ya usada para las cuentas. La tarea de patrocinios reintenta los envíos pendientes con la misma clave, hasta diez intentos dentro de 23 horas. El estado «Correo enviado» indica que el proveedor aceptó el envío. El panel no confirma lectura ni llegada a la bandeja.

El enlace abre `/publicidad/pagar?solicitud=…`. La cuenta debe ser titular del anuncio. Abrir un correo o seguir su enlace no crea un pedido. El anunciante confirma la compra en la página y la tienda genera o reanuda su pago. El aviso deja de ser elegible al retirar o pagar el anuncio.

Ejecuta `bun test tests/sponsor-mail.test.js` para simular el proveedor y `psql -X -v ON_ERROR_STOP=1 -f tests/sponsor-mail.sql` en PostgreSQL de prueba para comprobar permisos, exclusiones y reintentos.

### Monigotes 2026

Aplica `supabase/migrations/20261228010000_monigotes.sql` después de las migraciones de cuentas. Las visitas se guardan en el navegador. El voto es reemplazable y la foto se limita a una por cuenta confirmada y parada. El servidor acepta JPEG de hasta 3,5 MB, elimina metadatos y guarda una versión reducida. En Administración → Métricas → Fotos de monigotes, revisa la parada y descarta imágenes con personas identificables. Se muestran hasta cuatro fotos aprobadas recientes por parada. Eliminar una foto permite enviar otra.

Verifica el mapa y los tramos con `bun test tests/monigotes.test.js tests/seasonal-plans.test.js`. En una base aislada, ejecuta `tests/monigotes.sql` para comprobar los permisos y el ciclo de publicación.
