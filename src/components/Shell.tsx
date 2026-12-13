"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "./Providers";
import { Curvas, Icon, Marca } from "./Icon";
import { supabase, supabaseConfigurado } from "@/lib/supabase";
import { CUERPOS } from "@/lib/catalogo";

type Ic = Parameters<typeof Icon>[0]["n"];
const GRUPOS: { titulo: string; links: [string, string, Ic][] }[] = [
  { titulo: "Explorar", links: [["/", "Inicio", "inicio"], ["/mapa", "Mapa en vivo", "mapa"]] },
  { titulo: "Actuar", links: [["/reportar", "Reportar un punto", "reportar"], ["/casos", "Casos", "casos"]] },
  { titulo: "Medir", links: [["/calidad", "Calidad del agua", "agua"]] },
  { titulo: "Analizar", links: [["/evidencia", "Evidencia del impacto", "evidencia"]] },
  { titulo: "Administrar", links: [["/cuerpos", "Cuerpos de agua", "config"]] },
];

function activo(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
}

function Selector({ compacto = false }: { compacto?: boolean }) {
  const { cuerpos, cuerpo, setCuerpoId } = useApp();
  if (!cuerpo) return null;
  const sel = (
    <select id={compacto ? "sel-cuerpo-m" : "sel-cuerpo"} aria-label="Cuerpo de agua" value={cuerpo.id} onChange={(e) => setCuerpoId(e.target.value)}>
      {cuerpos.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
    </select>
  );
  if (compacto) return sel;
  return (
    <div className="switch">
      <label htmlFor="sel-cuerpo">Cuerpo de agua · {CUERPOS[cuerpo.tipo].nombre.toLowerCase()}</label>
      {sel}
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? "/";
  const { session, perfil } = useApp();
  const nombre = perfil?.nombre ?? session?.user.email ?? "";
  const rol = perfil?.rol === "admin" ? "Administrador" : perfil?.rol === "gestor" ? "Gestor" : "Ciudadano";
  const salir = () => { if (supabaseConfigurado) supabase().auth.signOut(); };

  return (
    <div className="app">
      <aside className="side" aria-label="Navegación principal">
        <Curvas />
        <div className="side-in">
          <Link href="/" className="logo"><Marca /><b>Cuenca Viva</b></Link>
          <Selector />
          <nav aria-label="Secciones" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {GRUPOS.map((g) => (
              <div className="navgroup" key={g.titulo}>
                <span>{g.titulo}</span>
                {g.links.map(([href, txt, ic]) => (
                  <Link key={href} href={href} className="navlink" aria-current={activo(path, href) ? "page" : undefined}>
                    <Icon n={ic} />{txt}
                  </Link>
                ))}
              </div>
            ))}
          </nav>
          <div className="side-foot">
            {session ? (
              <>
                <div className="who"><span className="avatar">{(nombre[0] ?? "?").toUpperCase()}</span><div><b style={{ fontSize: 14 }}>{nombre}</b><small>{rol}</small></div></div>
                <button className="side-btn" type="button" onClick={salir}>Cerrar sesión</button>
              </>
            ) : (
              <Link className="side-btn" href="/ingresar">Ingresar o crear cuenta</Link>
            )}
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <Link href="/" aria-label="Inicio"><Marca size={28} /></Link>
          <Selector compacto />
          {session ? <button className="side-btn" type="button" onClick={salir}>Salir</button> : <Link className="side-btn" href="/ingresar">Ingresar</Link>}
        </header>
        <main className="content">{children}</main>
        <nav className="bottomnav" aria-label="Secciones">
          <Link href="/" aria-current={activo(path, "/") ? "page" : undefined}><Icon n="inicio" />Inicio</Link>
          <Link href="/mapa" aria-current={activo(path, "/mapa") ? "page" : undefined}><Icon n="mapa" />Mapa</Link>
          <Link href="/reportar" className="cta" aria-current={activo(path, "/reportar") ? "page" : undefined}><span className="dot"><Icon n="reportar" /></span></Link>
          <Link href="/casos" aria-current={activo(path, "/casos") ? "page" : undefined}><Icon n="casos" />Casos</Link>
          <Link href="/calidad" aria-current={activo(path, "/calidad") ? "page" : undefined}><Icon n="agua" />Agua</Link>
        </nav>
      </div>
    </div>
  );
}
