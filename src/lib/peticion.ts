import { codigo, diasDesde, ESTADO_NOMBRE, TIPOS_PROBLEMA } from "./catalogo";
import type { Caso } from "./types";

export function textoPeticion(c: Caso, entidad: string, cuerpo: string, tramo: string | null): string {
  return `Bogotá D.C., [fecha]

Señores
${entidad}
Ciudad

Asunto: Derecho de petición sobre el caso ${codigo(c.numero)}, ${cuerpo}

En ejercicio del derecho fundamental de petición (artículo 23 de la Constitución Política y Ley 1755 de 2015), solicito información y acciones sobre el siguiente punto de contaminación, que lleva ${diasDesde(c.estado_desde)} días en estado "${ESTADO_NOMBRE[c.estado]}" sin solución:

- Tipo: ${TIPOS_PROBLEMA[c.tipo_problema].nombre}
- Cuerpo de agua: ${cuerpo}${tramo ? `\n- Tramo: ${tramo}` : ""}
- Ubicación: ${c.lat !== null && c.lng !== null ? `${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}` : "ver registro"}
- Descripción: ${c.descripcion}

Solicito: 1) informar qué acciones se han adelantado; 2) indicar la fecha prevista para corregir el punto; 3) informar el área responsable del caso.

Adjunto el registro fotográfico y la ubicación del punto. Recibiré respuesta en [correo o dirección].

Atentamente,

[Nombre de quien firma]
[Documento]
[Junta de acción comunal o institución educativa]`;
}
