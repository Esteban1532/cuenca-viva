"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import type { Caso, CuerpoAgua } from "@/lib/types";
import { ESTADO_NOMBRE, TIPOS_PROBLEMA, codigo } from "@/lib/catalogo";

export const COLOR_ESTADO: Record<string, string> = {
  reportado: "#B23A2E", entregado: "#B23A2E", en_ejecucion: "#C27A14", cerrado: "#C27A14", verificado: "#2B7148",
};

const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

function Encuadre({ casos, activo }: { casos: Caso[]; activo: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (!activo) return;
    const pts = casos.filter((c) => c.lat !== null && c.lng !== null).map((c) => [c.lat as number, c.lng as number] as [number, number]);
    if (pts.length >= 2) map.fitBounds(pts, { padding: [36, 36], maxZoom: 17 });
  }, [casos, activo, map]);
  return null;
}

function Enfocar({ caso }: { caso: Caso | undefined }) {
  const map = useMap();
  useEffect(() => {
    if (caso && caso.lat !== null && caso.lng !== null) map.flyTo([caso.lat, caso.lng], Math.max(map.getZoom(), 16), { duration: 0.6 });
  }, [caso, map]);
  return null;
}

export function MapaCasos({ cuerpo, casos, seleccion, onSelect, clase = "map", ajustar = true }: {
  cuerpo: CuerpoAgua; casos: Caso[]; seleccion: string | null; onSelect: (id: string) => void; clase?: string; ajustar?: boolean;
}) {
  const sel = casos.find((c) => c.id === seleccion);
  const orden = casos.slice().sort((a, b) => (a.estado === "verificado" ? -1 : 0) - (b.estado === "verificado" ? -1 : 0));
  return (
    <MapContainer key={cuerpo.id} center={[cuerpo.lat, cuerpo.lng]} zoom={cuerpo.zoom} className={clase} scrollWheelZoom>
      <TileLayer url={TILES} attribution={ATTR} maxZoom={19} />
      <Encuadre casos={casos} activo={ajustar} />
      <Enfocar caso={sel} />
      {orden.filter((c) => c.lat !== null && c.lng !== null).map((c) => {
        const s = seleccion === c.id;
        return (
          <CircleMarker key={c.id} center={[c.lat as number, c.lng as number]} radius={s ? 12 : c.prioridad >= 12 && c.estado !== "verificado" ? 9 : 7}
            pathOptions={{ color: s ? "#142228" : "#FFFFFF", weight: s ? 3 : 2, fillColor: COLOR_ESTADO[c.estado], fillOpacity: c.estado === "verificado" ? 0.7 : 0.95 }}
            eventHandlers={{ click: () => onSelect(c.id) }}>
            <Tooltip direction="top" offset={[0, -6]}>{codigo(c.numero)} · {TIPOS_PROBLEMA[c.tipo_problema].nombre} · {ESTADO_NOMBRE[c.estado]}</Tooltip>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}

function Clic({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function Seguir({ punto }: { punto: [number, number] | null }) {
  const map = useMap();
  useEffect(() => { if (punto) map.setView(punto, Math.max(map.getZoom(), 16)); }, [punto, map]);
  return null;
}

export function MapaElegir({ centro, zoom, punto, onPick, clase = "map small" }: {
  centro: [number, number]; zoom: number; punto: [number, number] | null; onPick: (lat: number, lng: number) => void; clase?: string;
}) {
  return (
    <MapContainer center={punto ?? centro} zoom={zoom} className={clase} scrollWheelZoom>
      <TileLayer url={TILES} attribution={ATTR} maxZoom={19} />
      <Clic onPick={onPick} />
      <Seguir punto={punto} />
      {punto && <CircleMarker center={punto} radius={11} pathOptions={{ color: "#FFFFFF", weight: 3, fillColor: "#1D6A87", fillOpacity: 1 }} />}
    </MapContainer>
  );
}
