# Cuenca Viva

Plataforma para registrar, priorizar, corregir y verificar la contaminación de cuerpos de agua: quebradas, ríos, lagos, embalses, humedales, acuíferos y costas. El primer caso de aplicación es la quebrada La Nutria, en la localidad de San Cristóbal (Bogotá).

**Sitio en línea:** https://cuenca-viva-tau.vercel.app

## Tecnologías

| Pieza | Tecnología |
| --- | --- |
| Aplicación web | Next.js 15 (App Router), React 19, TypeScript |
| Base de datos, cuentas y fotos | Supabase: Postgres con seguridad por filas, Auth y Storage |
| Mapas | Leaflet con mapas de OpenStreetMap |
| Despliegue | Vercel |

## Pantallas

- **Tablero:** casos abiertos, verificados, aguas negras corregidas, casos fuera de plazo y actividad reciente.
- **Mapa:** cada caso sobre el mapa real, filtrado por tipo de contaminación.
- **Reportar:** formulario de campo con ubicación (mapa o GPS) y foto; el caso se entrega solo a la entidad responsable. Incluye la demostración del canal de WhatsApp.
- **Casos:** tablero por estados (reportado, entregado, en ejecución, cerrado, verificado); los gestores avanzan los casos.
- **Detalle del caso:** historial, foto, ubicación y borrador de derecho de petición.
- **Calidad del agua:** cómo cambia el monitoreo según el cuerpo de agua, los tipos de contaminación, los sensores y el reporte de mediciones, que evalúa los datos y crea casos.
- **Evidencia:** simulación de Monte Carlo con y sin el sistema, con supuestos ajustables.
- **Cuerpos de agua:** guía por tipo, tramos, entidades, responsables por tipo de problema, y roles de usuario.

## Puesta en marcha local

1. Instala dependencias: `npm install`
2. En Supabase, crea un proyecto. En **SQL Editor** pega y corre todo `supabase/schema.sql`.
3. Copia `.env.example` como `.env.local` y pon la **Project URL** y la **anon public key** (Supabase > Project Settings > API).
4. Arranca: `npm run dev` y abre http://localhost:3000
5. Crea tu cuenta en **Ingresar**. Para volverte administrador, corre en el SQL Editor la última línea de `schema.sql` con tu correo.

> Si la confirmación por correo está activa en Supabase (Authentication > Providers > Email), tendrás que confirmar el correo antes de ingresar.

## Despliegue en Vercel

1. Sube el proyecto a un repositorio de GitHub.
2. En Vercel: **Add New > Project**, importa el repositorio.
3. En **Environment Variables** agrega `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. **Deploy**. Luego, en Supabase > Authentication > URL Configuration, pon la URL de Vercel como **Site URL**.

## Roles

| Rol | Puede |
| --- | --- |
| Ciudadano | Ver todo, reportar puntos y cargar mediciones |
| Gestor | Además, cambiar el estado de los casos y agregar notas |
| Administrador | Además, configurar cuerpos de agua, tramos, entidades, responsables y roles |

## Referencias usadas en las reglas de calidad

- Oxígeno disuelto mínimo de 4 mg/L para preservar flora y fauna (criterio que recoge el DANE).
- Resolución 631 de 2015: pH de 6 a 9, grasas y aceites hasta 20 mg/L, DQO hasta 200 mg/L, aumento de temperatura hasta 5 °C (para vertimientos).
- Los multiplicadores frente a la referencia del sitio son umbrales del piloto, no normas.

La simulación de la pantalla Evidencia usa supuestos ajustables, no mediciones.

## Autor

Esteban Reinoso, desarrollador de software. [GitHub](https://github.com/Esteban1532) · [LinkedIn](https://www.linkedin.com/in/estebanreinoso-779295346)
