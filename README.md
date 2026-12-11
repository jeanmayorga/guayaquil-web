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
