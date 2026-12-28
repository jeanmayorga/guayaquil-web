import { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/container";

export const metadata: Metadata = {
  title: { absolute: "Términos y condiciones | Guayaquil.app" },
  description:
    "Términos y condiciones de uso de Guayaquil.app: naturaleza del sitio, exactitud de la información de eventos, propiedad intelectual y responsabilidad.",
  alternates: { canonical: "/terminos" },
  openGraph: { url: "/terminos", images: ["/portada.jpg"] },
  robots: { index: true, follow: true },
};

const UPDATED = "14 de diciembre de 2026";

export default function TerminosPage() {
  return (
    <Container>
      <article className="mx-auto max-w-3xl">
        <p className="eyebrow mb-3">Guayaquil.app · Información legal</p>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
          Términos y condiciones
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Última actualización: {UPDATED}
        </p>

        <div className="mt-8 flex flex-col gap-6 leading-relaxed text-muted-foreground [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground [&_a]:font-medium [&_a]:text-cyan-600 [&_a]:underline dark:[&_a]:text-cyan-400">
          <p>
            Al acceder y usar{" "}
            <strong className="text-foreground">Guayaquil.app</strong> (el
            “sitio”) aceptas estos términos y condiciones. Si no estás de
            acuerdo con ellos, te pedimos que no utilices el sitio.
          </p>

          <h2>Sobre el sitio</h2>
          <p>
            Guayaquil.app es una agenda cultural informativa que reúne y
            organiza información pública sobre eventos, conciertos y shows en
            Guayaquil, Ecuador, además de una guía turística de la ciudad. El
            acceso a la agenda es gratuito y su propósito es ayudarte a
            descubrir qué hacer en la ciudad.
          </p>

          <h2>Exactitud de la información</h2>
          <p>
            Procuramos que la información de los eventos (fechas, horarios,
            lugares y precios) sea correcta y esté actualizada, pero puede
            cambiar sin previo aviso por decisión de los organizadores. Las
            fichas de la agenda incluyen enlaces a las páginas de los
            organizadores o boleterías. Te recomendamos{" "}
            <strong className="text-foreground">
              confirmar siempre los detalles y comprar tus entradas directamente
              en la fuente oficial
            </strong>{" "}
            antes de asistir.
          </p>

          <h2>Compra de entradas</h2>
          <p>
            Las compras en boleterías externas se rigen por los términos y
            condiciones de cada proveedor. Guayaquil.app no participa en esas
            transacciones ni es responsable de ellas, de su disponibilidad,
            precios, cargos o políticas de reembolso.
          </p>

          <h2>Tickets de particulares</h2>
          <p>
            En <Link href="/tickets">Tickets</Link> puedes ofrecer entradas
            propias que la boletería permita transferir. El equipo revisa cada
            solicitud antes de publicarla, recibe las consultas y coordina el
            contacto por WhatsApp. Una consulta no reserva entradas. La revisión
            no garantiza la autenticidad ni el acceso al evento. Comprueba la
            transferencia con la boletería antes de pagar. Guayaquil.app no
            procesa pagos de entradas.
          </p>

          <h2>Publicaciones y promoción</h2>
          <p>
            Verifica tu correo y envía los cambios al equipo editorial. Al
            proponer una ficha declaras que tienes permiso para compartir sus
            datos e imágenes. Podemos devolver o retirar contenido incorrecto.
            Las campañas llevan una indicación de publicidad. Solicitar una
            propuesta no genera cobros.
          </p>
          <h2>Publicidad en Monigotes 2026</h2>
          <p>
            Este espacio exclusivo cuesta USD 100 con IVA. El envío y la
            aprobación no reservan el espacio. La venta termina el 31 de
            diciembre de 2026 a las 23:45 de Guayaquil. El anuncio se muestra
            desde la confirmación de PayPhone hasta las 23:59 de ese día, sin
            renovación ni garantía de resultados.
          </p>
          <h2>Anuncios por 30 días</h2>
          <p>
            Tras la aprobación editorial, el anunciante puede realizar un pago
            único de USD 100 con IVA incluido a través de PayPhone. El mensaje
            aprobado se identifica como publicidad en el destino elegido durante
            30 días desde la confirmación del pago. No se renueva
            automáticamente. Puede compartir espacio con otros anuncios y no
            modifica los votos ni garantiza resultados. Consulta el estado en{" "}
            <Link href="/espacios#pedidos">Mis compras</Link>.
          </p>
          <h2>Invitaciones y espacios destacados</h2>
          <p>
            Las cinco plantillas se pueden previsualizar gratuitamente con marca
            de agua. Estándar cuesta USD 9,99 por invitación e incluye enlace,
            mapa, cuenta regresiva y confirmaciones. Premium cuesta USD 19,99 e
            incluye además música y control de ingreso por QR. Los datos del
            diseño quedan fijos al pagar. Comparte el enlace solo con los
            invitados. Puedes pausarlo desde Mis compras. Se admite una
            respuesta por navegador y hasta 1.000 respuestas por invitación. La
            lista cierra doce horas después del inicio. Usa únicamente textos,
            imágenes y música que tengas permiso de compartir.
          </p>
          <p>
            Registrar un evento o local es gratis y requiere revisión. Los
            eventos destacados cuestan USD 10 por hasta siete días en Descubrir,
            con límite al inicio del evento. Los negocios destacados cuestan USD
            15 por treinta días en Dónde comer y Descubrir. El plazo corre desde
            la confirmación del pago. Retirar la ficha interrumpe su
            visibilidad. Las posiciones se comparten y se identifican como
            publicidad. No se garantizan visitas ni ventas.
          </p>
          <p>
            Son pagos únicos con IVA incluido a través de PayPhone. Si el
            regreso se interrumpe, pulsa Verificar pago en{" "}
            <Link href="/espacios#pedidos">Mis compras</Link> antes de volver a
            pagar. Para problemas o solicitudes de devolución,{" "}
            <Link href="/contacto">contáctanos</Link> con la referencia del
            pedido.
          </p>
          <h2>Servicios para negocios y organizadores</h2>
          <p>
            Por USD 7 el afiche individual incluye dos imágenes PNG y un enlace
            al evento elegido. Revisa la muestra y asegúrate de tener permiso
            para publicarla. Los archivos reflejan los datos al comprar. La
            difusión en redes corre por tu cuenta.
          </p>
          <p>
            El menú QR cuesta USD 19 al mes, la página de organizador USD 29 y
            las reservas USD 39 por local al mes. Los precios incluyen IVA. Cada
            pago activa un mes desde la confirmación. Puedes renovar manualmente
            en los últimos siete días para sumar un mes al vencimiento o
            reactivar después por un mes desde el nuevo pago. No hay débitos
            automáticos. Pausar una página no detiene el plazo. Los servicios de
            restaurantes requieren una ficha aprobada y visible. Al vencer, la
            página queda fuera de línea hasta la renovación.
          </p>
          <p>
            El restaurante mantiene actualizados los precios, productos,
            horarios y cupos. Los pedidos se coordinan en WhatsApp. Las reservas
            son gratuitas para el comensal y se confirman según los cupos de
            cada turno. Si el local cambia los horarios o pausa la página, debe
            atender las reservas previas o comunicar y gestionar su cancelación.
            El cliente puede cancelar antes del turno en el mismo navegador. El
            local solo debe usar los datos para gestionar la reserva.
          </p>
          <p>
            La página del organizador reúne eventos propios, publicados y
            vigentes. Las visitas y clics son indicadores orientativos. Los
            servicios no incluyen entradas ni publicidad destacada. Para revisar
            un cobro, consulta <Link href="/espacios#pedidos">Mis compras</Link>
            .
          </p>
          <h2>Cartelera semanal</h2>
          <p>
            La muestra es gratuita. Por un pago único de USD 15 puedes descargar
            una historia en PNG y un PDF con enlaces para hasta cuatro funciones
            de un establecimiento en un período de siete días. La compra no
            incluye publicidad, entradas ni renovación automática. Debes tener
            autorización del establecimiento u organizador. Revisa la muestra
            antes de pagar. PayPhone procesa el pago. Los archivos quedan
            disponibles en tu cuenta al confirmarlo. Puedes corregir una vez las
            horas de las funciones futuras manteniendo el día. Vuelve a
            descargar los archivos para compartir los cambios. Para consultas
            sobre pagos o problemas con la entrega,
            <Link href="/contacto"> contáctanos</Link> con la referencia de tu
            pedido.
          </p>
          <h2>Rutas, cine y gastronomía</h2>
          <p>
            Los presupuestos son orientativos. Confirma precios, disponibilidad,
            horarios, reservas y tiempos de traslado con cada establecimiento.
            Compartir una ruta o votar no reserva servicios.
          </p>
          <h2>Propiedad intelectual</h2>
          <p>
            El diseño, los textos originales (como la guía de la ciudad) y la
            organización del sitio pertenecen a Guayaquil.app. Los nombres,
            imágenes y descripciones de los eventos pertenecen a sus respectivos
            organizadores y titulares de derechos, y se muestran con fines
            informativos y de referencia. Si eres titular de derechos y deseas
            que retiremos o corrijamos algún contenido, escríbenos desde la{" "}
            <Link href="/contacto">página de contacto</Link>.
          </p>

          <h2>Comunidad de Guayaquil</h2>
          <p>
            Solo puedes proponer fichas locales que estés autorizado a
            representar. Revisamos las solicitudes antes de publicarlas y
            podemos retirarlas. El responsable debe mantener los datos vigentes
            y retirar la ficha cuando deje de ser válida. Las compras y acuerdos
            con terceros se gestionan directamente con ellos.
          </p>
          <h2>Uso aceptable</h2>
          <p>
            Te comprometes a usar el sitio de forma lícita y a no intentar
            dañarlo, sobrecargarlo, extraer sus datos de forma masiva ni
            interferir con su funcionamiento o el de sus proveedores.
          </p>

          <h2>Limitación de responsabilidad</h2>
          <p>
            El sitio se ofrece “tal cual”, sin garantías de ningún tipo. En la
            medida que lo permita la ley, Guayaquil.app no será responsable de
            daños derivados del uso o la imposibilidad de uso del sitio, ni de
            decisiones tomadas con base en la información publicada.
          </p>

          <h2>Cambios en los términos</h2>
          <p>
            Podemos actualizar estos términos en cualquier momento. Los cambios
            entran en vigor al publicarse en esta página. El uso continuado del
            sitio implica la aceptación de la versión vigente.
          </p>

          <h2>Contacto</h2>
          <p>
            Si tienes dudas sobre estos términos, escríbenos desde la{" "}
            <Link href="/contacto">página de contacto</Link>.
          </p>
        </div>
      </article>
    </Container>
  );
}
