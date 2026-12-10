/**
 * Tablero Kanban: cuatro columnas (propuesta → en proceso → hecha → descartada), arrastrar y soltar con dnd-kit.
 * Mover a «descartada» pide un motivo; a «hecha», un comentario opcional. Cada movimiento deja un evento en la base.
 */
import { useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { usePersistente } from '@/hooks/usePersistente';
import { createPortal } from 'react-dom';
import { DndContext, DragOverlay, PointerSensor, useDroppable, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core';
import type { Estado, Responsable } from '@/lib/database.types';
import { ESTADOS } from '@/constants/estados';
import { asignarResponsable, cambiarEstado, type Recomendacion } from '@/services/recomendaciones';
import TarjetaRec, { CuerpoTarjeta, type Contexto } from './TarjetaRec';
import DetalleRec from './DetalleRec';
import MotivoDescarte from './MotivoDescarte';
import { mensajeError } from '@/utils/errores';

interface Props {
  recomendaciones: Recomendacion[];
  contexto: (r: Recomendacion) => Contexto;
  aplicarLocal: (fn: (prev: Recomendacion[]) => Recomendacion[]) => void;
}

function Columna({ estado, hijos, cantidad }: { estado: (typeof ESTADOS)[number]; hijos: React.ReactNode; cantidad: number }) {
  const { setNodeRef, isOver } = useDroppable({ id: estado.id });
  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[60vh] flex-col overflow-hidden rounded-card border border-t-4 shadow-card transition ${estado.franja} ${
        isOver ? 'border-mc-blue bg-sky-50/70 ring-2 ring-mc-blue/30' : 'border-mc-hair/70 bg-mc-sup/70'
      }`}
    >
      <div className={`flex items-start justify-between gap-2 px-3 py-2.5 ${estado.fondo}`}>
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-mc-navy">
            <span className={`h-2 w-2 rounded-full ${estado.punto}`} />
            {estado.label}
          </div>
          <div className="mt-0.5 text-[11px] leading-snug text-mc-grey">{estado.hint}</div>
        </div>
        <span className="rounded-full bg-mc-sup px-2 py-0.5 font-mono text-xs font-semibold text-mc-navy shadow-sm">{cantidad}</span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-2">
        {hijos}
        {cantidad === 0 && <div className="grid flex-1 place-items-center rounded-lg border border-dashed border-mc-hair text-[11px] text-mc-grey">Soltá una tarjeta acá</div>}
      </div>
    </div>
  );
}

export default function Tablero({ recomendaciones, contexto, aplicarLocal }: Props) {
  const [activa, setActiva] = useState<Recomendacion | null>(null);
  // la tarjeta abierta se recuerda por pestaña: al refrescar o volver, el detalle sigue abierto
  const { pathname } = useLocation();
  const [abiertaId, setAbiertaId] = usePersistente<string | null>(`tarjeta:${pathname}`, null);
  const abierta = abiertaId ? (recomendaciones.find((r) => r.id === abiertaId) ?? null) : null;
  const setAbierta = (r: Recomendacion | null) => setAbiertaId(r ? r.id : null);
  // El navegador dispara un clic al soltar: se ignora durante un instante para no abrir el detalle sin querer.
  const finArrastre = useRef(0);
  const abrir = (r: Recomendacion) => {
    if (Date.now() - finArrastre.current > 300) setAbierta(r);
  };
  // cierre pendiente de confirmar: descartar pide motivo; pasar a «hecha» ofrece dejar un comentario
  const [pendiente, setPendiente] = useState<{ rec: Recomendacion; a: 'descartada' | 'hecha' } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sensores = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  async function mover(rec: Recomendacion, a: Estado, motivo?: string, autorComentario?: Responsable | null) {
    if (rec.estado === a) return;
    const antes = rec.estado;
    aplicarLocal((prev) => prev.map((r) => (r.id === rec.id ? { ...r, estado: a, motivoDescarte: a === 'descartada' ? (motivo ?? null) : null } : r)));
    try {
      await cambiarEstado(rec, a, 'Equipo MarComms', motivo, autorComentario ?? rec.responsable);
      setError(null);
    } catch (e) {
      aplicarLocal((prev) => prev.map((r) => (r.id === rec.id ? { ...r, estado: antes } : r)));
      setError(mensajeError(e));
    }
  }

  async function cambiarResponsable(rec: Recomendacion, responsable: Responsable | null) {
    if (rec.responsable === responsable) return;
    const antes = rec.responsable;
    aplicarLocal((prev) => prev.map((r) => (r.id === rec.id ? { ...r, responsable } : r)));
    try {
      await asignarResponsable(rec.id, responsable, 'Equipo MarComms');
      setError(null);
    } catch (e) {
      aplicarLocal((prev) => prev.map((r) => (r.id === rec.id ? { ...r, responsable: antes } : r)));
      setError(mensajeError(e));
    }
  }

  /** Mover desde el tablero o desde el detalle: los cierres pasan antes por el diálogo. */
  function pedirMover(rec: Recomendacion, a: Estado) {
    if (rec.estado === a) return;
    if (a === 'descartada' || a === 'hecha') setPendiente({ rec, a });
    else void mover(rec, a);
  }

  function alSoltar(ev: DragEndEvent) {
    finArrastre.current = Date.now();
    setActiva(null);
    const rec = ev.active.data.current?.rec as Recomendacion | undefined;
    const destino = ev.over?.id as Estado | undefined;
    if (!rec || !destino || rec.estado === destino) return;
    pedirMover(rec, destino);
  }

  const abiertaActual = abierta;

  return (
    <>
      {error && <div className="mb-3 rounded-card border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">No se pudo guardar: {error}</div>}
      <DndContext sensors={sensores} onDragStart={(ev: DragStartEvent) => setActiva(ev.active.data.current?.rec as Recomendacion)} onDragEnd={alSoltar} onDragCancel={() => ((finArrastre.current = Date.now()), setActiva(null))}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {ESTADOS.map((estado) => {
            const lista = recomendaciones.filter((r) => r.estado === estado.id);
            return (
              <Columna
                key={estado.id}
                estado={estado}
                cantidad={lista.length}
                hijos={lista.map((r) => (
                  <TarjetaRec key={r.id} rec={r} ctx={contexto(r)} onAbrir={abrir} onResponsable={(x) => void cambiarResponsable(r, x)} />
                ))}
              />
            );
          })}
        </div>
        {createPortal(
          <DragOverlay dropAnimation={{ duration: 180, easing: 'ease-out' }}>{activa ? <CuerpoTarjeta rec={activa} ctx={contexto(activa)} arrastrando /> : null}</DragOverlay>,
          document.body,
        )}
      </DndContext>

      {abiertaActual && (
        <DetalleRec
          rec={abiertaActual}
          ctx={contexto(abiertaActual)}
          relacionadas={abiertaActual.campanaId ? recomendaciones.filter((r) => r.campanaId === abiertaActual.campanaId && r.id !== abiertaActual.id) : []}
          onAbrir={setAbierta}
          onCerrar={() => setAbierta(null)}
          onMover={(a) => pedirMover(abiertaActual, a)}
          onResponsable={(x) => void cambiarResponsable(abiertaActual, x)}
        />
      )}
      {pendiente && (
        <MotivoDescarte
          titulo={pendiente.rec.titulo}
          modo={pendiente.a}
          responsable={pendiente.rec.responsable}
          onCancelar={() => setPendiente(null)}
          onConfirmar={(texto, autor) => {
            const { rec, a } = pendiente;
            setPendiente(null);
            void mover(rec, a, texto || undefined, autor);
          }}
        />
      )}
    </>
  );
}
