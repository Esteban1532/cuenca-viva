"use client";

import Link from "next/link";
import { supabaseConfigurado } from "@/lib/supabase";
import { useApp } from "./Providers";
import { Esqueleto } from "./ui";

/** Muestra avisos cuando falta configuración, sesión o cuerpo de agua. */
export function Gate({ children, sesion = false }: { children: React.ReactNode; sesion?: boolean }) {
  const { listo, session, cuerpo, errorCatalogo } = useApp();
  if (!supabaseConfigurado) {
    return (
      <div className="card">
        <h2>Falta conectar la base de datos</h2>
        <p>Crea el archivo <code>.env.local</code> con la URL y la anon key de tu proyecto de Supabase (mira <code>.env.example</code>) y reinicia la app.</p>
      </div>
    );
  }
  if (!listo) return <div className="stack"><Esqueleto alto={90} /><Esqueleto alto={320} /></div>;
  if (errorCatalogo) {
    const sinTablas = /does not exist|schema cache|PGRST205|42P01/i.test(errorCatalogo);
    return (
      <div className="card">
        <h2>{sinTablas ? "Faltan las tablas en Supabase" : "No se pudo conectar con Supabase"}</h2>
        <p>{sinTablas
          ? "La conexión funciona, pero la base de datos está vacía. Corre supabase/schema.sql en el SQL Editor de Supabase y recarga esta página."
          : "Revisa en .env.local que la URL sea https://TU-PROYECTO.supabase.co y que la anon key esté completa, y reinicia la app."}</p>
        <p className="note">Detalle técnico: {errorCatalogo}</p>
      </div>
    );
  }
  if (sesion && !session) {
    return (
      <div className="card">
        <h2>Necesitas una cuenta</h2>
        <p>Cada reporte queda con su autor, así las entidades saben a quién responder.</p>
        <div className="row"><Link className="btn primary" href="/ingresar">Ingresar o crear cuenta</Link></div>
      </div>
    );
  }
  if (!cuerpo) {
    return (
      <div className="card">
        <h2>Todavía no hay cuerpos de agua</h2>
        <p>Corre <code>supabase/schema.sql</code> en Supabase para crear el piloto de la quebrada La Nutria, o crea uno desde <Link href="/cuerpos">Cuerpos de agua</Link>.</p>
      </div>
    );
  }
  return <>{children}</>;
}
