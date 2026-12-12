# Guayaquil.app · Próximos pasos

Actualizado el 11 de diciembre de 2026. La entrega cubre las funciones 1 a 8 para visitantes y el portal de publicación directa de la sección 9. La app móvil sigue en pausa. [Contacto](https://www.guayaquil.app/contacto#publicar) mantiene la alternativa por correo y el canal de correcciones.

## Qué se puede probar hoy

| N.º | Experiencia | Prueba de aceptación |
| --- | --- | --- |
| 1 | [Mis planes](https://www.guayaquil.app/mis-planes) | Guardar desde la tarjeta, volver por la ficha, recargar y quitar. El estado se conserva en el mismo navegador. |
| 2 | Calendario personal | Elegir función y comparar fecha, hora, recinto y enlace en Google Calendar y en el archivo ICS. Si no hay cierre publicado, el archivo omite DTEND. |
| 3 | Alertas | Aceptar los permisos, guardar un plan y cambiar la fecha en pruebas. Se espera un aviso. Una segunda sincronización sin cambios no debe repetirlo. Probar la baja. |
| 4 | Compartir | Revisar el texto de WhatsApp antes de enviarlo. Abrir el enlace copiado en otra pestaña y verificar la misma función. |
| 5 | [Calendario](https://www.guayaquil.app/events?vista=calendario) | Elegir día, buscar y filtrar por hora de inicio. La mañana termina a las 12h00 y la tarde a las 18h00. Recargar la URL y volver desde una ficha. |
| 6 | [Mapa](https://www.guayaquil.app/events?vista=mapa) | Acercar los grupos, elegir sector y recinto, comprobar la ruta. Denegar ubicación y seguir usando la lista. Las distancias son aproximadas y en línea recta. |
| 7 | [Gratis](https://www.guayaquil.app/planes/gratis) y [deporte](https://www.guayaquil.app/events?categoria=deportes) | Contrastar con la fuente. Un canje, una tarifa omitida o una localidad agotada no cuentan como entrada libre. |
| 8 | Ficha práctica | Revisar edad, puertas, duración, accesibilidad, parqueo, cargos y última consulta. Un dato ausente se identifica como tal. |

## Propuesta futura de revisión editorial

1. Definir responsables de revisión, horarios de atención, reglas de aceptación, privacidad y plazos de conservación. Preparar entorno de pruebas separado y un conjunto de fichas ficticias con duplicados, precios contradictorios, cambio de fecha y cancelación.
2. Implementar las tablas privadas, autenticación, roles, políticas por fila, pruebas de aislamiento y bitácora. Construir primero la cola de revisión mínima para evitar recibir propuestas sin nadie que las atienda.
3. Habilitar el flujo de propuestas a un grupo invitado de organizadores. Mantener el correo actual mientras se mide la revisión de principio a fin.
4. Incorporar reportes públicos y automatizar la entrada de incidencias de las seis ticketeras. Abrir el registro general únicamente tras validar el piloto y preparar reversión.

## 9. Portal de organizadores

**Disponible en el código.** El portal `/publicar` permite entrar con correo y contraseña sin confirmar el buzón, crear borradores, gestionar hasta cinco imágenes privadas en S3, elegir portada, publicar, editar y despublicar eventos propios. Cada ficha admite una fecha de inicio, cierre opcional, un precio base y un enlace de entradas. La [guía de configuración](../README.md#publicar-mi-evento) detalla los ajustes de acceso y almacenamiento.

**Ampliación propuesta.** Añadir revisión editorial y permitir que un organizador verificado envíe, edite y retire propuestas. Las fichas públicas solo cambian después de una decisión registrada.

### Recorrido propuesto

- Solicitar nombre de la organización, contacto privado, web oficial y evidencia de que representa al evento. Una persona revisora verifica la organización y cualquier reclamo sobre una ficha importada.
- Borrador recuperable con nombre, descripción, categoría, afiche autorizado, crédito, recinto, dirección, localidad, enlace oficial y funciones en hora de Ecuador. Cada función admite hora final desconocida, tarifas en USD, IVA, cargos, condiciones, venta, canje, gratuidad o agotamiento. Añadir edades, apertura de puertas, accesibilidad y estacionamiento.
- Antes del envío, mostrar la ficha tal como la verá el visitante. Comparar título normalizado, recinto y hora con la agenda existente. Ofrecer vincular una fuente a la misma función o crear otra fecha. Conservar la URL canónica y los favoritos cuando sea un duplicado.
- Una versión pasa por los estados de borrador, enviada, en revisión, requiere cambios, aprobada, publicada, rechazada y retirada. Cada devolución indica qué falta. Las modificaciones de una ficha pública crean otra versión que conserva la anterior hasta aprobarse.
- Reprogramaciones y cancelaciones tienen prioridad. Solicitar comunicado verificable, retirar la acción de compra cuando corresponda, revalidar páginas y notificar a suscriptores afectados solo tras confirmar el cambio.

### Datos y permisos

| Entidad propuesta | Campos y reglas principales |
| --- | --- |
| organizations, memberships | Identificador, verificación, responsable, relación con usuario autenticado y rol. Cada integrante solo ve su organización. |
| venues, venue_aliases | Nombre canónico, alias, sala, sector, ciudad, punto revisado y fecha de comprobación. |
| submissions, submission_versions | Organización, referencia opcional a events, versión, estado, contenido, autor, fechas y motivo. Bloquear aprobación de una versión sustituida. |
| sessions, ticket_options | Fechas locales, zona, cierre opcional, modalidad, importes decimales, restricciones, cargos y disponibilidad. |
| media, event_sources | Objeto privado, derechos de uso, validación, URL e identidad de origen. Unicidad por proveedor e identificador de origen. |
| field_overrides | Campo, valor revisado, prueba, responsable y vigencia. Una nueva importación respeta la corrección vigente y genera incidencia si discrepa. |

Aplicar RLS por pertenencia y comprobar permisos en el servidor. Mantener datos de contacto y borradores fuera de la API pública. El token del importador nunca llega al navegador. Validar tipo real, tamaño y dimensiones del afiche, retirar metadatos y producir una imagen segura. Rechazar enlaces sin HTTPS, HTML ejecutable y destinos de compra sin comprobar. Limitar frecuencia de envíos y definir un canal para pedir correcciones o retirar contenido.

**Criterios de salida.** Una organización no puede leer ni modificar propuestas ajenas. Una propuesta sin aprobar no aparece en buscador, mapa, sitemap ni API. Dos aprobaciones simultáneas producen una sola ficha. Editar y devolver un borrador conserva su historial. Revisar el flujo por teclado y con pantalla pequeña. Medir tiempo mediano de publicación, devoluciones y duplicados evitados.

## 10. Panel de revisión y reportes

### Entrada y resolución

- Cada ficha ya permite preparar un correo con el evento y su enlace. Conectar «Reportar un dato» a la bandeja cuando exista. Permitir indicar función, campo, motivo, corrección, enlace de respaldo y contacto opcional. Entregar un identificador privado de seguimiento y limitar reenvíos repetidos.
- Recibir también los fallos de agenda_runs, fichas no actualizadas, discrepancias entre tabla y localidad, cambios fuertes de precio y posibles duplicados. Conservar el valor anterior y la evidencia con su hora. Agrupar por ficha, campo y tipo de problema.
- Filtrar por prioridad, fuente, fecha, recinto, estado y responsable. Destacar cancelaciones, enlaces de compra incorrectos y cambios en las siguientes 24 horas. Mostrar cada ejecución con duración, importaciones, duplicados, pendientes, precios ausentes y advertencias.
- En el detalle, comparar la versión pública, la propuesta y la fuente. Permitir asignar, solicitar evidencia, corregir, fusionar, rechazar, reintentar una ficha o revertir una corrección. Exigir motivo. Reintentar no debe generar una nueva ficha ni duplicar avisos.
- Usar una transacción para escribir la decisión, versión y registro de auditoría. Tras confirmar, invalidar caché de portada, agenda, ficha, planes, Mis planes y sitemap. Separar la entrega de avisos en una cola con clave única por cambio y suscripción.

### Roles y almacenamiento

- Visitante con acceso de creación limitado a un reporte. Organizador con acceso a sus propuestas y respuestas. Revisor con acceso a la bandeja y publicación. Administrador con gestión de permisos y restauración. Exigir segundo factor a roles internos y revisar privilegios periódicamente.
- Se proponen las tablas reports, review_tasks, audit_log y notification_outbox. Registrar estado, actor, fecha, motivo, referencias y versión sin incluir secretos en logs. Guardar contactos aparte y definir una fecha de eliminación. La bitácora debe ser de solo anexado para usuarios de la aplicación.
- Una incidencia puede estar abierta, asignada, esperando evidencia, corregida, descartada o reabierta. Cada cierre contiene una resolución. Compartir con el reportante únicamente el estado de su propio reporte, si solicita seguimiento.

**Criterios de salida.** Probar un precio de $1 contradictorio, una tarifa de pareja, seis funciones del mismo evento, una ficha lenta y una ausencia temporal. Verificar que una corrección persiste tras dos importaciones, que el público no puede listar reportes y que revertir recupera la versión anterior. Medir tiempo hasta primera revisión y resolución, pendientes por antigüedad, reincidencias y calidad por fuente.

## Operación y vuelta atrás

- Mantener un interruptor independiente para recepción de propuestas, reportes y publicación. Ante una incidencia, suspender el ingreso de datos y conservar la cartelera pública y el canal de contacto. Restaurar la versión anterior y volver a validar la ficha, la API y los avisos.
- Probar las migraciones en una copia sin datos personales, hacer respaldo y ensayar restauración. Desplegar primero cambios de esquema compatibles, luego el código. No eliminar tablas ni columnas durante una reversión de la interfaz.
- Antes de abrir el piloto, acordar quién atiende urgencias y quién verifica fuentes, coordenadas y disponibilidad. Documentar el procedimiento de baja, retiro de imágenes y cambios de titular.
- La app móvil sigue fuera del alcance. La agenda web y el diseño adaptable son el canal de esta entrega.
