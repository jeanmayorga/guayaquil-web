# Fútbol en Guayaquil

La sección `/futbol` cubre encuentros de LigaPro en el Monumental, el George Capwell y el Christian Benítez. Cada página de estadio muestra también los otros eventos de la agenda en ese recinto. Las coordenadas son referencias del estadio. Las puertas de acceso y los parqueaderos habilitados dependen del operativo de cada partido.

## Programación y entradas

El cron de la agenda lee el [calendario de LigaPro](https://ligapro.ec/calendario/) dos veces al día. Usa los [datos del carrusel oficial](https://ligapro.ec/informacion/fixtures/dataPartidos.php) y conserva el identificador del partido para actualizar la misma ficha si cambia la hora. Importa partidos por sede, con fecha y hora local confirmadas. El listado de próximos partidos y los avisos dejan de incluirlos al inicio. Los marcadores finales se consultan aparte con una hora de caché. Si esa lectura falla, la agenda sigue disponible.

- **Barcelona SC**. La [sección de boletos](https://www.barcelonasc.com.ec/tickets/) y los comunicados del club enlazan a [Eventum](https://tickets.eventum.ec/). Cuando un comunicado coincide con el rival, la fecha, la hora y el estadio, la ficha enlaza a la publicación. Solo se extraen importes de la columna de hinchas de las tablas de localidades. Los precios publicados como imagen se consultan en el comunicado.
- **Emelec**. El [listado de venta del club](https://app.emelec.com.ec/listar-eventos) permite dirigir al comprador a una ficha cuando existe un enlace de venta que coincide con el rival y la fecha. Si no lo hay se muestra el canal general.
- **Guayaquil City**. El [sitio del club](https://www.guayaquilcityfc.com/) ofrece acceso a su aplicación para comprar entradas. Los precios y la disponibilidad se consultan allí.

El proveedor `ligapro` aparece en `/api/events/health` después de la primera sincronización. Cero próximos partidos es válido entre temporadas. Un calendario vacío, un identificador repetido o la ausencia de un partido ya programado requiere revisar el registro en `agenda_runs`. Los partidos omitidos se conservan. Una cancelación explícita o un traslado a otro estadio fuera de cobertura retira la ficha de la agenda.

## Verificación

Con las variables de Supabase de la agenda, este comando consulta el calendario y calcula las actualizaciones sin escribir ni enviar avisos.

```sh
bun -e 'import {syncFootball} from "./src/scripts/football"; await syncFootball(true)'
```

Ejecuta `bun test tests/football.test.js` para probar fechas, sedes, boletos y avisos sin depender de la temporada. En la web, sigue a un equipo en `/futbol`, recarga `/mis-planes` y comprueba que se conserva. Los equipos usan claves reservadas `equipo-*` en los favoritos existentes. Con los avisos activados, la comparación incluye ambos equipos del partido y genera un único aviso por encuentro aunque se sigan ambos. La entrega real se prueba solo con una suscripción propia en un entorno aislado.

## Fotografías

Las imágenes de `public/estadios` son versiones de 1280 px de Wikimedia Commons. Se muestran con recorte adaptable y mantienen sus licencias originales.

| Archivo local | Obra y autoría | Licencia |
| --- | --- | --- |
| monumental.jpg | [Estadio BSC, GabrielEche](https://commons.wikimedia.org/wiki/File:Estadio_BSC.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| capwell.jpg | [Estadio Capwell, César Muñoz / Agencia de Noticias ANDES](https://commons.wikimedia.org/wiki/File:ESTADIO_CAPWELL.jpg) | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| christian-benitez.jpg | [Estadio Chucho Benítez, Rosaelisil4](https://commons.wikimedia.org/wiki/File:Estadio_Chucho_Benítez.jpg) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
