import { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/container";

export const metadata: Metadata = {
  title: { absolute: "Política de privacidad | Guayaquil.app" },
  description:
    "Política de privacidad de Guayaquil.app: qué datos recopilamos, uso de cookies, Google Analytics y Google AdSense, y tus derechos.",
  alternates: { canonical: "/politica-de-privacidad" },
  openGraph: { url: "/politica-de-privacidad", images: ["/portada.jpg"] },
  robots: { index: true, follow: true },
};

const UPDATED = "26 de diciembre de 2026";

export default function PoliticaDePrivacidadPage() {
  return (
    <Container>
      <article className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
          Política de privacidad
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Última actualización: {UPDATED}
        </p>

        <div className="mt-8 flex flex-col gap-6 leading-relaxed text-muted-foreground [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground [&_a]:font-medium [&_a]:text-cyan-600 [&_a]:underline dark:[&_a]:text-cyan-400 [&_ul]:ml-5 [&_ul]:list-disc [&_ul]:space-y-2">
          <p>
            En <strong className="text-foreground">Guayaquil.app</strong> nos
            tomamos en serio la privacidad de quienes visitan el sitio. Esta
            política explica qué información recopilamos, cómo la usamos y qué
            opciones tienes al respecto. Al usar este sitio web aceptas las
            prácticas descritas a continuación.
          </p>

          <h2>Quiénes somos</h2>
          <p>
            Guayaquil.app es una agenda cultural que reúne información pública
            sobre eventos, conciertos y shows en Guayaquil, Ecuador, y una guía
            turística de la ciudad. El sitio es operado de forma independiente.
            Puedes contactarnos en cualquier momento a través de nuestra{" "}
            <Link href="/contacto">página de contacto</Link>.
          </p>

          <h2>Qué información recopilamos</h2>
          <p>
            No te pedimos que crees una cuenta ni que nos entregues datos
            personales para navegar el sitio. La información que se recopila es
            principalmente técnica y anónima:
          </p>
          <ul>
            <li>
              Datos de navegación y uso (páginas visitadas, tiempo en el sitio,
              tipo de dispositivo y navegador, país aproximado) recogidos
              mediante herramientas de analítica.
            </li>
            <li>
              Dirección IP y cookies o identificadores similares utilizados por
              nuestros proveedores de analítica y publicidad.
            </li>
            <li>
              La información que decidas enviarnos voluntariamente al
              escribirnos por correo electrónico.
            </li>
          </ul>

          <h2>Conteos de uso del sitio</h2>
          <p>
            Guayaquil.app cuenta vistas y acciones por día y sección en las
            páginas públicas. Estos totales internos no incluyen tu identidad,
            textos de búsqueda, dirección IP ni coordenadas. Respetamos las
            señales de privacidad del navegador Do Not Track y Global Privacy
            Control para estos conteos. El servidor limita el exceso de
            solicitudes con una huella temporal que cambia cada minuto.
          </p>
          <p>
            Cuando llegas desde un enlace de campaña, usamos las etiquetas UTM
            de fuente, medio, campaña, contenido y término para medir visitas,
            vistas de fichas, guardados y clics a boleterías. Guardamos estas
            etiquetas en la pestaña para atribuir las acciones a la última
            campaña hasta que pasen 30 minutos sin actividad. En Supabase
            conservamos totales diarios por campaña. Para la campaña de
            EcuadorAPI, también enviamos las etiquetas acordadas a Google
            Analytics. Evita incluir datos personales en ellas.
          </p>
          <h2>Ruta de los monigotes</h2>
          <p>
            Las paradas que marcas como visitadas se guardan en tu navegador.
            Si votas o envías una foto, vinculamos el aporte a tu cuenta de
            Supabase. Se muestran los totales de votos y las fotos aprobadas
            por el equipo editorial, sin mostrar tu correo ni tu nombre.
            Quitamos los metadatos de la foto antes de guardarla. Puedes
            solicitar su retiro desde la página de contacto.
          </p>
          <h2>Registro y actividad de tu cuenta</h2>
          <p>
            Contamos las visitas por pestaña y día sin guardar un identificador
            de visitante. Durante la visita, la pestaña puede conservar por 30
            minutos de inactividad la primera página pública, la fuente, el
            medio y la campaña. Solo los vinculamos a una cuenta nueva si nos
            autorizas al registrarte. No copiamos la dirección completa de la
            página de origen ni los términos de búsqueda.
          </p>
          <p>
            El equipo editorial puede consultar tu correo, la fecha de registro,
            el estado de confirmación y el último acceso. Con tu permiso también
            puede consultar tu origen de registro, tus favoritos actuales, las
            últimas 30 acciones compartidas en páginas públicas y si regresaste
            después de guardar un plan. Usamos estos datos para mejorar el
            sitio. Puedes activar esta opción después del registro, sin
            recuperar visitas anteriores. Al retirarla en{" "}
            <Link href="/mis-planes">Mis planes</Link>, eliminamos el origen y
            el historial de tu cuenta. Las señales de privacidad del navegador
            detienen la medición de nuevas visitas y acciones.
          </p>
          <h2>Cuentas de organizadores</h2>
          <p>
            Si decides <Link href="/publicar">publicar un evento</Link>, usamos
            Supabase para gestionar tu cuenta y guardar tus eventos e imágenes.
            Puedes entrar con correo y contraseña o con Google. Si eliges Google,
            Supabase recibe tu identificador, correo y datos básicos de perfil,
            como tu nombre y foto. Los usamos para identificar tu cuenta. Tu
            contraseña de Google permanece en Google.
          </p>
          <p>
            Una cookie temporal permite completar el acceso con Google y volver
            a la sección que abriste. Otra cookie mantiene tu sesión en este
            navegador hasta que sales o la sesión vence. Tu correo de acceso y
            tus borradores son privados.
          </p>
          <p>
            Al publicar, los visitantes pueden ver y compartir el nombre del
            organizador, los detalles y las imágenes que incluyas. Evita añadir
            datos personales. Al despublicar, la ficha vuelve a tus borradores.
            Para pedir la eliminación de tu cuenta, usa la página de{" "}
            <Link href="/contacto">contacto</Link>.
          </p>
          <h2>Invitaciones y espacios destacados</h2>
          <p>
            Guardamos el diseño, los archivos autorizados y la fecha de las
            invitaciones para compartirlos con quien tenga el enlace. El
            anfitrión puede pausarlo. El borrador puede permanecer en la pestaña
            durante el inicio de sesión. El navegador del invitado guarda un
            identificador aleatorio para recuperar su respuesta. El anfitrión ve
            el nombre, la respuesta y, cuando corresponde, el registro de
            ingreso. El lector procesa las imágenes de la cámara en el
            dispositivo.
          </p>
          <p>
            Vinculamos la compra con tu cuenta, importe, referencia, estado y,
            para destacados, la ficha y su vigencia. PayPhone recibe los datos
            de tarjeta en su formulario. Para solicitar acceso o eliminación de
            datos, usa <Link href="/contacto">Contacto</Link>.
          </p>
          <h2>Espacios publicitarios</h2>
          <p>
            Conservamos el texto de tu anuncio en la pestaña mientras accedes a
            tu cuenta. Si se aprueba la solicitud, usamos tu correo verificado
            para enviarte un enlace de pago a través de Resend. Registramos el
            estado del envío para gestionar reintentos y evitar duplicados. Solo
            el titular puede abrir la solicitud y pagarla.
          </p>
          <h2>Afiches, menús, organizadores y reservas</h2>
          <p>
            Guardamos la selección y el diseño de los afiches para permitir su
            descarga. La información que el titular publica en una página
            activa, incluido el número comercial de WhatsApp, es visible para
            los visitantes. Al abrir WhatsApp se comparte el detalle del pedido
            con ese servicio. Guayaquil.app no almacena ese carrito. Contamos
            visitas y clics en perfiles de organizadores por día. Una marca de
            sesión en la pestaña ayuda a evitar visitas duplicadas.
          </p>
          <p>
            Para confirmar una reserva guardamos nombre, teléfono, horario,
            cantidad de personas y estado. Son accesibles para el titular del
            local, quien puede gestionar y eliminar reservas pasadas o
            canceladas. El navegador conserva la referencia privada de la
            reserva para que puedas cancelarla. Para corregir o eliminar datos,{" "}
            <Link href="/contacto">contáctanos</Link>.
          </p>
          <h2>Carteleras semanales</h2>
          <p>
            Vinculamos los pedidos con tu cuenta y guardamos la selección de
            eventos, diseño, horas, importe, estado y referencias de pago para
            gestionar las descargas, las correcciones y el soporte. El equipo
            autorizado puede revisar el correo y el estado del pedido. Al pagar,
            PayPhone recibe el importe y la referencia. Ingresas los datos de
            tarjeta directamente en PayPhone. Guayaquil.app no almacena esos
            datos. Si compartes una muestra, el enlace identifica las funciones
            públicas y el diseño elegido.
          </p>
          <h2>Fichas de comunidad</h2>
          <p>
            Vinculamos tu cuenta con las fichas enviadas. El equipo editorial
            puede consultar tu correo para comprobar la solicitud. Al aprobarla
            publicamos los textos, enlaces y contacto comercial que autorizaste.
            Desde Mis fichas puedes retirar una publicación. Para solicitar la
            eliminación de datos usa <Link href="/contacto">Contacto</Link>.
          </p>
          <h2>Pasaporte digital</h2>
          <p>
            Guardamos las paradas que marcas en el almacenamiento local de tu
            navegador. El pasaporte funciona sin GPS y no sincroniza tus visitas
            con tu cuenta. Puedes retirar cada marca en el pasaporte o borrar
            los datos del sitio en tu navegador.
          </p>
          <h2>Listas, votos y negocios</h2>
          <p>
            El voto por una hueca se vincula a tu cuenta para contar una sola
            elección. Solo el total es público. Puedes cambiar o retirar tu
            voto. Las recomendaciones de nuevos lugares se envían al equipo
            editorial para revisión.
          </p>
          <p>
            Al guardar un plan, crear una lista o votar, usamos una cookie
            aleatoria de 30 días y conservamos su huella para contar una
            preferencia por navegador. Los rankings agregan los últimos siete
            días. El enlace de una lista permite consultar sus paradas,
            horarios, presupuesto y recuentos durante 30 días. Compártelo solo
            con tu grupo.
          </p>
          <p>
            Los revisores reciben los reportes, las solicitudes y el correo de
            contacto de los organizadores. Publicamos las fichas aprobadas y los
            contactos comerciales indicados. Al abrir una imagen externa, el
            proveedor puede recibir tu dirección IP. Puedes retirar tu ficha en
            Negocios o pedir asistencia en Contacto.
          </p>
          <h2 id="tickets">Venta y consulta de tickets</h2>
          <p>
            Cuando ofreces tickets o consultas un anuncio, guardamos en Supabase
            tu nombre, WhatsApp y los datos de la solicitud. El equipo
            autorizado usa estos datos para revisar anuncios y coordinar la
            venta. Solo publicamos el evento, la función, la localidad, la
            cantidad y el precio tras aprobar el anuncio. Para actualizar o
            retirar una solicitud, <Link href="/contacto">escríbenos</Link> con
            tu referencia.
          </p>
          <h2>Mis planes, avisos y ubicación</h2>
          <p>
            Como invitado, guardas favoritos en este navegador. Al iniciar
            sesión, los nuevos favoritos y seguimientos se sincronizan con tu
            cuenta. Puedes importar los anteriores desde Mis planes, lo que
            quita la copia de invitado de este navegador. Tus favoritos de
            cuenta se conservan hasta que los quites o elimines tu cuenta,
            incluso si decides no compartir tu historial. Si activas los avisos
            enviamos al servidor la suscripción de tu navegador, las claves de
            entrega y las referencias de tus favoritos y seguimientos para
            comparar cambios. Puedes desactivar los avisos en{" "}
            <Link href="/mis-planes">Mis planes</Link>. Al hacerlo eliminamos la
            suscripción del servidor. El servicio de notificaciones de tu
            navegador interviene en la entrega.
          </p>
          <p>
            Al abrir el mapa se solicitan imágenes a OpenStreetMap. Si eliges
            ver recintos cercanos, calculamos la distancia en tu dispositivo. No
            guardamos tus coordenadas. Al abrir una ruta, compartir por WhatsApp
            o añadir una fecha a Google Calendar se aplican las condiciones de
            esos servicios.
          </p>
          <h2>Cookies y tecnologías similares</h2>
          <p>
            Usamos cookies y tecnologías similares para que el sitio funcione
            correctamente, recordar tus preferencias (como el tema claro u
            oscuro), medir la audiencia y mostrar anuncios. Puedes configurar tu
            navegador para bloquear o eliminar las cookies; ten en cuenta que
            algunas funciones del sitio podrían dejar de funcionar como esperas.
          </p>

          <h2>Google Analytics</h2>
          <p>
            Medimos el uso de los filtros, las búsquedas sin resultados, los
            clics hacia cada ticketera y la visibilidad de los espacios
            publicitarios. También medimos cuánto tarda en aparecer el contenido
            principal, la respuesta a las interacciones y la estabilidad visual.
            Las mediciones de rendimiento no incluyen el texto de búsqueda ni
            los filtros de la URL. Los enlaces compartidos contienen los filtros
            y el texto de búsqueda. Evita ingresar datos personales en el
            buscador de la agenda.
          </p>
          <p>
            Utilizamos Google Analytics para entender de forma agregada y
            anónima cómo se usa el sitio y así mejorarlo. Google Analytics
            utiliza cookies para recopilar información de uso. Puedes obtener
            más información en la{" "}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
            >
              Política de privacidad de Google
            </a>{" "}
            e instalar el{" "}
            <a
              href="https://tools.google.com/dlpage/gaoptout"
              target="_blank"
              rel="noopener noreferrer"
            >
              complemento de inhabilitación de Google Analytics
            </a>
            .
          </p>

          <h2>Publicidad de Google (AdSense)</h2>
          <p>
            Este sitio muestra anuncios a través de Google AdSense. Ten en
            cuenta lo siguiente:
          </p>
          <ul>
            <li>
              Proveedores externos, incluido Google, utilizan cookies para
              mostrar anuncios basados en tus visitas anteriores a este y a
              otros sitios web.
            </li>
            <li>
              El uso que hace Google de las cookies de publicidad le permite a
              él y a sus socios mostrar anuncios a los usuarios en función de su
              visita a este sitio o a otros sitios de Internet.
            </li>
            <li>
              Puedes inhabilitar la publicidad personalizada visitando la{" "}
              <a
                href="https://www.google.com/settings/ads"
                target="_blank"
                rel="noopener noreferrer"
              >
                Configuración de anuncios de Google
              </a>
              . También puedes optar por que proveedores externos dejen de usar
              cookies para la publicidad personalizada en{" "}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
              >
                www.aboutads.info/choices
              </a>
              .
            </li>
          </ul>
          <p>
            Para más información sobre cómo Google gestiona los datos en sus
            productos publicitarios, consulta{" "}
            <a
              href="https://policies.google.com/technologies/partner-sites"
              target="_blank"
              rel="noopener noreferrer"
            >
              cómo utiliza Google la información de sitios o aplicaciones que
              usan sus servicios
            </a>
            .
          </p>

          <h2>Enlaces a sitios de terceros</h2>
          <p>
            Las fichas de eventos enlazan a los sitios oficiales de sus
            organizadores o boleterías (por ejemplo, para comprar entradas).
            También incrustamos mapas de Google Maps. No somos responsables de
            las prácticas de privacidad ni del contenido de esos sitios de
            terceros. Te recomendamos revisar sus propias políticas.
          </p>

          <h2>Tus derechos</h2>
          <p>
            Puedes gestionar o eliminar las cookies desde la configuración de tu
            navegador y ajustar tus preferencias de publicidad en los enlaces
            indicados arriba. Si deseas que atendamos cualquier consulta sobre
            tus datos, escríbenos a través de la{" "}
            <Link href="/contacto">página de contacto</Link>.
          </p>

          <h2>Cambios en esta política</h2>
          <p>
            Podemos actualizar esta política de privacidad para reflejar cambios
            en nuestras prácticas o por motivos legales. Publicaremos cualquier
            cambio en esta misma página e indicaremos la fecha de la última
            actualización.
          </p>
        </div>
      </article>
    </Container>
  );
}
