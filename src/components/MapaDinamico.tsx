"use client";

import dynamic from "next/dynamic";

const cargando = () => <div className="skel" style={{ height: "100%", minHeight: 300 }} aria-label="Cargando mapa" />;

export const MapaCasos = dynamic(() => import("./Mapa").then((m) => m.MapaCasos), { ssr: false, loading: cargando });
export const MapaElegir = dynamic(() => import("./Mapa").then((m) => m.MapaElegir), { ssr: false, loading: cargando });
