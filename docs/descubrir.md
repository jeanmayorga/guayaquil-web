# Descubrir Guayaquil

## Qué se puede probar

- La portada conduce a ocho formas de elegir un plan. En `/descubrir` busca por nombre, artista acreditado, sala, sector, organizador o plato. Compara el orden sugerido, la personalización según favoritos del navegador y el ranking de siete días. El ranking requiere dos navegadores distintos por ficha.
- `/cine` agrupa las funciones del día por película, complejo y formato. Selecciona una hora para llevarla al planificador. La cartelera integrada es de [Multicines](https://www.multicines.com.ec/?cityId=12). Supercines tiene un enlace de consulta.
- `/comer` combina una selección editorial con fichas revisadas. Solo muestra «Abierto ahora» cuando dispone de horarios. Precio aproximado por persona, carta, fotos, horarios, promociones y WhatsApp dependen de la información de cada local. Una reserva requiere confirmación del establecimiento.
- En `/armar-plan` define día, hora de inicio, personas y presupuesto total. Las sugerencias usan precios conocidos. Al añadir otras opciones manualmente, se indica si faltan importes. Comprueba traslados, duración, cargos y disponibilidad. Abre el recorrido en Maps o crea una lista para votar. Cualquiera que reciba el enlace puede ver las opciones y el presupuesto. Caduca en 30 días y cada navegador puede cambiar su voto.
- `/mis-planes` conserva favoritos en el navegador y permite proponer hasta diez eventos al grupo. El resumen del fin de semana es opcional. Se envía el jueves tras una sincronización completa a partir de las 10 h de Ecuador si hay eventos. Usa la suscripción web y las claves VAPID actuales.
- En la app Expo hay agenda, búsqueda, compartir y favoritos locales. Los accesos a las secciones de la ciudad abren la web. La app y cada navegador guardan preferencias independientes.

## Instalación en un entorno de prueba

1. Aplica las migraciones en orden. Después de `20261212050000_ticket_market.sql` instala [20261212061000_city.sql](../supabase/migrations/20261212061000_city.sql) antes de activar esta versión del servidor. Reutiliza el token de escritura existente. Las funciones de usuarios necesitan también la sesión de Supabase.
2. Configura SMTP y muestra el código `{{ .Token }}` en las [plantillas de Supabase](https://supabase.com/docs/guides/auth/auth-email-templates) de alta, acceso con código y recuperación. Prueba un correo de control en `/cuenta` y `/cuenta?recuperar=1`. Las cuentas antiguas también deben comprobar su buzón antes de enviar contenido.
3. Da acceso editorial con el UUID de una cuenta del equipo comprobada. El permiso de revisión de tickets sigue separado.

```sql
insert into agenda_private.editors(user_id) values (:uuid_del_editor)
on conflict do nothing;
```

4. En `/publicar` envía una propuesta con la cuenta de un autor. En `/administracion` usa una segunda cuenta para devolverla o aprobarla con motivo. Comprueba que una edición pendiente conserva la versión publicada. Desde la ficha pública envía un reporte y prueba ocultar y restaurar. En Ubicaciones corrige el punto verificado de un recinto. La corrección se comparte por nombre normalizado de recinto.
5. Desde `/negocios` envía una ficha con horario y una promoción con vencimiento. Tras aprobarla, comprueba filtros, edición y retirada. Antes de aprobar una campaña valida que la cuenta representa al anunciante y revisa el destino, la vigencia y el texto. Una solicitud nunca genera un cargo. Las ventas manuales solo registran una comisión estimada cuando hay una campaña aprobada para ese evento.
6. En Fuentes comprueba cada proveedor. Si LigaPro carece de historial, el botón de sincronización importa únicamente esa fuente y registra el resultado. La lectura de `/api/events/health` distingue espera, error, datos vencidos y éxito. Un calendario sin encuentros locales puede ser válido. El cron habitual continúa cubriendo los siete proveedores.

## Programación y contenido

- Configura el mismo secreto `CINEMA_SYNC_TOKEN` en el servidor y en GitHub Actions. La tarea [cine.yml](../.github/workflows/cine.yml) se ejecuta a las 06h20 y 13h20 de Ecuador. Se necesita Chrome. `bun src/scripts/cinema.ts` hace una consulta. `--snapshot` genera una copia local y `--sync` actualiza la base a través del servidor. Para pruebas define `CINEMA_URL` con el origen de la web de prueba. Si falta, la sincronización apunta a la web pública. Los horarios de días anteriores se descartan.
- Revisa `bun src/scripts/community.ts --dry-run` antes de importar la selección municipal. El mismo comando sin ese argumento escribe en la base configurada. Un taller o una actividad especial del [Museo Nacional del Cacao](https://guayaquil.gob.ec/museo-cacao-celebraciones-navidenas-talleres-familiares-agenda-cultural/) sin tarifa publicada queda por confirmar. La entrada a los [museos de acceso libre](https://guayaquil.gob.ec/descubre-cultura-historia-guayaquil-caminando-museos/) se trata por separado.
- El directorio de lugares, platos y establecimientos incluye referencias editoriales en [catalog.ts](../src/lib/city/catalog.ts). Comprueba las fuentes antes de cambiar precios u horarios. Las referencias de mapa incluyen [Las Cámaras](https://mapcarta.com/W429907961), [Centro Cristiano](https://mapcarta.com/W138801811), [Santa Ana Garden](https://www.vamoseventos.com/venue/santa-ana-garden-guayaquil) y [Palacio de Cristal](https://www.urbipedia.org/hoja/Palacio_de_Cristal_de_Guayaquil). Las fichas sin punto verificado siguen en la lista.
- También se cotejaron el [Teatro Centro Cívico](https://mapcarta.com/es/W302348400) y [Sociedad Anónima](https://yandex.com/maps/org/sociedad_an_nima_rooftop_bar/3121927598/). Las referencias de [Loja y Malecón](https://www.openstreetmap.org/node/316530018), [Abdón Calderón y Cacique Tomalá](https://www.openstreetmap.org/node/404008699) y [Malecón y Olmedo](https://www.openstreetmap.org/node/410910240) proceden de [OpenStreetMap y sus colaboradores](https://www.openstreetmap.org/copyright). El cruce de Malecón y Olmedo sirve como referencia para el [Centro Cultural Olmedo](https://guayaquil.gob.ec/patrimonio-historico-ciudad-recupera-esplendor-centro-cultural-olmedo/). Falta confirmar el punto exacto de la calle 38 y la G.
- Para reproducir las comprobaciones ejecuta `bun test`, `bun run lint` y `bun run build`. Solo en una copia de prueba migrada ejecuta `tests/city.sql`, `tests/organizers.sql` y `tests/tickets.sql` con `psql -v ON_ERROR_STOP=1 -f`. Cada prueba termina con una reversión.
