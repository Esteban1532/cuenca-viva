type Nombre =
  | "inicio" | "mapa" | "reportar" | "casos" | "agua" | "evidencia" | "config" | "salir" | "flecha"
  | "alerta" | "check" | "reloj" | "camara" | "ubicacion" | "buscar" | "lista" | "tablero" | "onda";

const P: Record<Nombre, React.ReactNode> = {
  inicio: <><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v9.5h13V10" /><path d="M10 19.5v-5h4v5" /></>,
  mapa: <><path d="m9 4-5.5 2v14L9 18l6 2 5.5-2V4L15 6 9 4Z" /><path d="M9 4v14M15 6v14" /></>,
  reportar: <><circle cx="12" cy="12" r="8.5" /><path d="M12 8v8M8 12h8" /></>,
  casos: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8 9h8M8 13h8M8 17h5" /></>,
  agua: <><path d="M12 3.5c3.2 4 5.5 7.2 5.5 10a5.5 5.5 0 0 1-11 0c0-2.8 2.3-6 5.5-10Z" /><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" /></>,
  evidencia: <><path d="M4 19.5h16" /><path d="M6.5 16V11M11 16V7M15.5 16v-6M20 16V5" /></>,
  config: <><circle cx="12" cy="12" r="3" /><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" /></>,
  salir: <><path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14" /><path d="M10 8l-4 4 4 4M6 12h10" /></>,
  flecha: <path d="M5 12h14M13 6l6 6-6 6" />,
  alerta: <><path d="M12 4 2.8 19.5h18.4L12 4Z" /><path d="M12 10v4.5M12 17.2v.3" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  reloj: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  camara: <><path d="M4 8.5h3l1.5-2.5h7L17 8.5h3v10H4z" /><circle cx="12" cy="13" r="3.2" /></>,
  ubicacion: <><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></>,
  buscar: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>,
  lista: <><path d="M9 6.5h11M9 12h11M9 17.5h11" /><circle cx="4.5" cy="6.5" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="17.5" r="1" /></>,
  tablero: <><rect x="3.5" y="4" width="5" height="16" rx="1.5" /><rect x="9.5" y="4" width="5" height="11" rx="1.5" /><rect x="15.5" y="4" width="5" height="7" rx="1.5" /></>,
  onda: <path d="M3 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0" />,
};

export function Icon({ n, size = 20, title }: { n: Nombre; size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"
      role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {P[n]}
    </svg>
  );
}

/** Marca: una gota recorrida por curvas de nivel. */
export function Marca({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 2.5c5.2 6.4 9 11.6 9 16.2a9 9 0 0 1-18 0c0-4.6 3.8-9.8 9-16.2Z" fill="#1D6A87" />
      <path d="M9.6 19.2c2.2-1.6 4.3-1.6 6.4 0s4.2 1.6 6.4 0M10.6 23.2c1.9-1.3 3.6-1.3 5.4 0s3.6 1.3 5.4 0" fill="none" stroke="#DCEBF1" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Curvas de nivel decorativas para la barra lateral. */
export function Curvas() {
  const lineas = Array.from({ length: 9 }, (_, i) => {
    const y = 40 + i * 24, a = 14 + i * 3;
    return `M-20 ${y} C 60 ${y - a}, 120 ${y + a}, 190 ${y - a / 2} S 300 ${y + a}, 340 ${y}`;
  });
  return (
    <svg className="contours" viewBox="0 0 320 260" preserveAspectRatio="none" aria-hidden="true">
      {lineas.map((d, i) => <path key={i} d={d} fill="none" stroke="#5DB2D3" strokeWidth={i % 3 === 0 ? 1.4 : 0.8} />)}
    </svg>
  );
}
