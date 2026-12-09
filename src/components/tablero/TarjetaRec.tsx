/** Una recomendación en el tablero: arrastrable entre columnas, clic para abrir el detalle. */
import { useDraggable } from '@dnd-kit/core';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import type { Recomendacion } from '@/services/recomendaciones';
import { ChipMarca, ChipPrioridad } from '@/components/shared/Ui';
import { PRIORIDAD_BY_ID } from '@/constants/estados';
import { campanaCorta, fecha, mesCorto } from '@/utils/formato';
import { actualizacionReciente } from '@/utils/revision';
import type { Responsable } from '@/lib/database.types';
import SelectorResponsable from './Responsable';

export interface Contexto {
  campana: string | null;
  grupo: string | null;
}

/** Dónde se hace la mejora: campaña › grupo; si abarca varias campañas, las nombra. */
export function ubicacionSem(rec: Recomendacion, ctx: Contexto): string {
  const ev = rec.evidencia;
  const varias = Array.isArray(ev.campanas) ? (ev.campanas as string[]) : [];
  if (varias.length > 1) return varias.map(campanaCorta).join(' · ');
  const grupos = Array.isArray(ev.anuncios) ? [...new Set((ev.anuncios as { grupo: string }[]).map((a) => a.grupo))] : [];
  const campana = ctx.campana ?? (typeof ev.campana === 'string' ? ev.campana : varias[0] ?? null);
  return [campana ? campanaCorta(campana) : null, grupos.length > 1 ? `${grupos.length} grupos` : (grupos[0] ?? ctx.grupo)].filter(Boolean).join(' › ');
}

export function CuerpoTarjeta({
  rec,
  ctx,
  arrastrando,
  onResponsable,
}: {
  rec: Recomendacion;
  ctx: Contexto;
  arrastrando?: boolean;
  /** Sin esto (la copia que sigue al mouse al arrastrar) el responsable se muestra como texto. */
  onResponsable?: (r: Responsable | null) => void;
}) {
  const ubicacion = rec.tipo === 'SEM' ? ubicacionSem(rec, ctx) : [rec.sitio, rec.pagina].filter(Boolean).join(' ');
  // solo en las abiertas: una hecha o descartada ya no se actualiza
  const act = rec.estado === 'propuesta' || rec.estado === 'en_proceso' ? actualizacionReciente(rec.evidencia) : null;
  return (
    <div className={`rounded-card border border-l-4 bg-mc-sup px-3 py-2.5 shadow-card transition ${arrastrando ? 'rotate-1 border-mc-blue shadow-elevada' : 'border-mc-hair/80 hover:-translate-y-0.5 hover:shadow-elevada'} ${PRIORIDAD_BY_ID[rec.prioridad]?.borde ?? ''}`}>
      <div className="mb-1.5 flex items-center gap-1.5">
        <ChipMarca marca={rec.marca} />
        <ChipPrioridad prioridad={rec.prioridad} />
        {act && (
          <span
            title={`Actualizada en la revisión mensual${act.fecha ? ` del ${fecha(act.fecha)}` : ''}${act.motivo ? `: ${act.motivo}` : ''}`}
            className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"
          >
            <RefreshCw size={10} /> Actualizada
          </span>
        )}
        {rec.verificadaApi && (
          <span title="La API confirmó que está aplicada" className="ml-auto text-mc-blue">
            <CheckCircle2 size={14} />
          </span>
        )}
      </div>
      <div className="text-[13px] font-semibold leading-snug text-mc-navy">{rec.titulo}</div>
      {ubicacion && <div className="mt-1 truncate text-[11px] text-mc-grey" title={ubicacion}>{ubicacion}</div>}
      {rec.tipo === 'SEM' && (
        <div className="mt-1.5">
          <SelectorResponsable valor={rec.responsable} onChange={onResponsable} compacto />
        </div>
      )}
      <div className="mt-1.5 flex items-center justify-between text-[11px] text-mc-grey">
        <span>{mesCorto(rec.mesAlta)}</span>
        {rec.estado === 'descartada' && rec.motivoDescarte && <span className="truncate pl-2 italic" title={rec.motivoDescarte}>{rec.motivoDescarte}</span>}
      </div>
    </div>
  );
}

export default function TarjetaRec({
  rec,
  ctx,
  onAbrir,
  onResponsable,
}: {
  rec: Recomendacion;
  ctx: Contexto;
  onAbrir: (r: Recomendacion) => void;
  onResponsable: (r: Responsable | null) => void;
}) {
  // La tarjeta original queda en su lugar (atenuada); la que sigue al mouse es la copia del DragOverlay.
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: rec.id, data: { rec } });
  return (
    <div
      ref={setNodeRef}
      style={{ opacity: isDragging ? 0.3 : 1 }}
      className="cursor-grab touch-none active:cursor-grabbing"
      onClick={() => onAbrir(rec)}
      {...listeners}
      {...attributes}
    >
      <CuerpoTarjeta rec={rec} ctx={ctx} onResponsable={onResponsable} />
    </div>
  );
}
