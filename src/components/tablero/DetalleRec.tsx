/** Panel lateral con el detalle de una recomendación: qué hacer, la evidencia y su historial. */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, X } from 'lucide-react';
import type { Estado, Responsable } from '@/lib/database.types';
import { ESTADOS, ESTADO_BY_ID, MARCA_BY_ID } from '@/constants/estados';
import { listarEventos, type Evento, type Recomendacion } from '@/services/recomendaciones';
import { Boton, ChipMarca, ChipPrioridad } from '@/components/shared/Ui';
import { fecha, fechaHora, mesCorto } from '@/utils/formato';
import { actualizacionReciente } from '@/utils/revision';
import type { Contexto } from './TarjetaRec';
import { FichaAnuncio, FichaPlan, type DatosAnuncio, type DatosPlan } from './Fichas';
import { FichaCampana, type DatosCampana } from './FichaCampana';
import SelectorResponsable from './Responsable';
import Comentarios from './Comentarios';

function valorEvidencia(v: unknown): string {
  if (typeof v === 'number') return v.toLocaleString('es-AR');
  if (typeof v === 'string') return v;
  if (v === null || v === undefined) return '—';
  return JSON.stringify(v);
}

/** Nombre completo de la campaña (como figura en Google Ads), o la lista si la tarjeta abarca varias. */
function campanaDe(rec: Recomendacion, ctx: Contexto): string {
  const varias = Array.isArray(rec.evidencia.campanas) ? (rec.evidencia.campanas as string[]) : [];
  if (varias.length) return varias.join(' · ');
  return ctx.campana ?? (typeof rec.evidencia.campana === 'string' ? rec.evidencia.campana : '—');
}

function grupoDe(rec: Recomendacion, ctx: Contexto): string {
  // todos los grupos que toca la tarjeta: los de sus anuncios, keywords y negativas de grupo
  const lista = (k: string) => (Array.isArray(rec.evidencia[k]) ? (rec.evidencia[k] as { grupo?: string }[]) : []);
  const grupos = [...new Set([...lista('anuncios'), ...lista('keywords'), ...lista('negativas')].map((x) => x.grupo).filter((g): g is string => !!g))];
  if (grupos.length) return grupos.join(' · ');
  return ctx.grupo ?? 'toda la campaña';
}

const TIPO_FICHA: Record<string, string> = { anuncio: 'Anuncio', plan: 'Plan', campana: 'Campaña', seo: 'SEO' };

export default function DetalleRec({
  rec,
  ctx,
  relacionadas,
  onCerrar,
  onMover,
  onAbrir,
  onResponsable,
}: {
  rec: Recomendacion;
  ctx: Contexto;
  /** Otras tarjetas de la misma campaña (el plan y las propuestas de anuncio se cruzan). */
  relacionadas: Recomendacion[];
  onCerrar: () => void;
  onMover: (a: Estado) => void;
  onAbrir: (r: Recomendacion) => void;
  onResponsable: (r: Responsable | null) => void;
}) {
  const [eventos, setEventos] = useState<Evento[]>([]);
  useEffect(() => {
    let vivo = true;
    listarEventos(rec.id, 50)
      .then((e) => vivo && setEventos(e))
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [rec.id, rec.estado]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onCerrar]);

  const ficha = rec.evidencia.ficha;
  // la ficha ya muestra todo; la tabla genérica queda para las tarjetas sin ficha (SEO)
  const evidencia = ficha ? [] : Object.entries(rec.evidencia);
  // las fichas «campana» y «seo» van al grano: la ficha ya dice dónde, así que arriba solo cliente y estado
  const alGrano = ficha === 'campana' || ficha === 'seo';
  const act = rec.estado === 'propuesta' || rec.estado === 'en_proceso' ? actualizacionReciente(rec.evidencia) : null;
  return createPortal(
    <div className="fixed inset-0 z-40 flex justify-end bg-mc-fuerte/30" onClick={onCerrar}>
      <aside
        className={`h-full w-full overflow-y-auto bg-mc-sup shadow-elevada animate-fade-in ${ficha === 'anuncio' || ficha === 'campana' || ficha === 'seo' ? 'max-w-5xl' : ficha === 'plan' ? 'max-w-3xl' : 'max-w-lg'}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-mc-hair bg-mc-sup px-5 py-4">
          <div>
            <div className="mb-1.5 flex items-center gap-1.5">
              <ChipMarca marca={rec.marca} />
              <ChipPrioridad prioridad={rec.prioridad} />
              <span className="text-[11px] text-mc-grey">{rec.tipo}</span>
            </div>
            <h2 className="text-base leading-snug">{rec.titulo}</h2>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="rounded-md p-1 text-mc-grey hover:bg-mc-tint hover:text-mc-navy">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-5 px-5 py-4 text-sm">
          {act && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-800">
              <span className="font-semibold">
                Actualizada en la revisión mensual{act.fecha ? ` del ${fecha(act.fecha)}` : ` de ${mesCorto(act.mes)}`}
                {rec.estado === 'en_proceso' ? ' (ya estaba en proceso)' : ''}.
              </span>
              {act.motivo ? ` ${act.motivo}` : ''}
            </p>
          )}
          <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1 text-[13px] md:grid-cols-[110px_1fr_110px_1fr]">
            <dt className="text-mc-grey">Cliente</dt>
            <dd className="text-mc-navy">{MARCA_BY_ID[rec.marca]?.label ?? rec.marca}</dd>
            {alGrano ? null : rec.tipo === 'SEM' ? (
              <>
                <dt className="text-mc-grey">Campaña</dt>
                <dd className="text-mc-navy">{campanaDe(rec, ctx)}</dd>
                <dt className="text-mc-grey">Grupo</dt>
                <dd className="text-mc-navy">{grupoDe(rec, ctx)}</dd>
              </>
            ) : (
              <>
                <dt className="text-mc-grey">Sitio</dt>
                <dd className="text-mc-navy">{rec.sitio ?? '—'}</dd>
                <dt className="text-mc-grey">Página</dt>
                <dd className="break-all text-mc-navy">{rec.pagina ?? '—'}</dd>
              </>
            )}
            <dt className="text-mc-grey">Estado</dt>
            <dd className="text-mc-navy">{ESTADO_BY_ID[rec.estado]?.label}</dd>
            {rec.tipo === 'SEM' && (
              <>
                <dt className="self-center text-mc-grey">Responsable</dt>
                <dd>
                  <SelectorResponsable valor={rec.responsable} onChange={onResponsable} />
                </dd>
              </>
            )}
            {!alGrano && (
              <>
                <dt className="text-mc-grey">Propuesta en</dt>
                <dd className="text-mc-navy">
                  {mesCorto(rec.mesAlta)}
                  {rec.origen ? ` · ${rec.origen}` : ''}
                </dd>
              </>
            )}
            {!alGrano && Array.isArray(rec.evidencia.revisiones) && rec.evidencia.revisiones.length > 0 && (
              <>
                <dt className="text-mc-grey">Revisada</dt>
                <dd className="text-mc-navy">
                  {(rec.evidencia.revisiones as { mes: string; accion?: string; datos_hasta?: string }[])
                    .map((v) => `${mesCorto(v.mes)}${v.accion ? ` · ${v.accion}` : ''}${v.datos_hasta ? ` (datos al ${v.datos_hasta})` : ''}`)
                    .join(' · ')}
                </dd>
              </>
            )}
            {rec.mesCierre && (
              <>
                <dt className="text-mc-grey">Cerrada en</dt>
                <dd className="text-mc-navy">{mesCorto(rec.mesCierre)}</dd>
              </>
            )}
            {rec.verificadaApi && (
              <>
                <dt className="text-mc-grey">Verificada</dt>
                <dd className="text-mc-blue">Confirmada por API el {fechaHora(rec.verificadaEn)}</dd>
              </>
            )}
          </dl>

          {ficha === 'campana' || ficha === 'seo' ? (
            <FichaCampana d={rec.evidencia as unknown as DatosCampana} problema={rec.detalle} />
          ) : ficha === 'anuncio' ? (
            <FichaAnuncio d={rec.evidencia as unknown as DatosAnuncio} />
          ) : ficha === 'plan' ? (
            <FichaPlan d={rec.evidencia as unknown as DatosPlan} conCampana={!!rec.campanaId} />
          ) : (
            <section>
              <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-mc-grey">Qué hacer</h3>
              <p className="whitespace-pre-line leading-relaxed">{rec.detalle}</p>
            </section>
          )}

          {relacionadas.length > 0 && (
            <section>
              <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-mc-grey">
                {ficha === 'plan' ? 'Propuestas de anuncio y otras tarjetas de esta campaña' : 'Otras tarjetas de esta campaña'}
              </h3>
              <ul className="overflow-hidden rounded-card border border-mc-hair">
                {relacionadas.map((r) => (
                  <li key={r.id} className="border-b border-mc-hair/70 last:border-b-0">
                    <button
                      type="button"
                      onClick={() => onAbrir(r)}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] transition hover:bg-mc-tint"
                    >
                      <span className="rounded bg-mc-tint2 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-mc-grey">
                        {TIPO_FICHA[String(r.evidencia.ficha)] ?? r.tipo}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-mc-navy">{r.titulo}</span>
                      <span className="shrink-0 text-[11px] text-mc-grey">{ESTADO_BY_ID[r.estado]?.label}</span>
                      <ChevronRight size={14} className="shrink-0 text-mc-grey" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {evidencia.length > 0 && (
            <section>
              <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-mc-grey">Evidencia</h3>
              <table className="w-full text-[13px]">
                <tbody>
                  {evidencia.map(([k, v]) => (
                    <tr key={k} className="border-t border-mc-tint2">
                      <td className="py-1 pr-3 text-mc-grey">{k.replaceAll('_', ' ')}</td>
                      <td className="py-1 text-right font-mono text-mc-navy">{valorEvidencia(v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {rec.motivoDescarte && (
            <section>
              <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-mc-grey">Motivo del descarte</h3>
              <p className="italic">{rec.motivoDescarte}</p>
            </section>
          )}

          <section>
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-mc-grey">Mover a</h3>
            <div className="flex flex-wrap gap-2">
              {ESTADOS.filter((e) => e.id !== rec.estado).map((e) => (
                <Boton key={e.id} tipo={e.id === 'descartada' ? 'peligro' : e.id === 'hecha' ? 'primario' : 'secundario'} onClick={() => onMover(e.id)}>
                  {e.label}
                </Boton>
              ))}
            </div>
          </section>

          <section>
            <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-mc-grey">Historial</h3>
            {eventos.length === 0 ? (
              <p className="text-mc-grey">Sin movimientos todavía.</p>
            ) : (
              <ul className="space-y-1 text-[13px]">
                {eventos.map((ev) => (
                  <li key={ev.id} className="flex flex-wrap gap-x-2 border-t border-mc-tint2 py-1">
                    <span className="font-mono text-mc-grey">{fechaHora(ev.creadoEn)}</span>
                    <span>
                      {ev.deEstado ? (ESTADO_BY_ID[ev.deEstado as Estado]?.label ?? ev.deEstado) : '—'} →{' '}
                      {ESTADO_BY_ID[ev.aEstado as Estado]?.label ?? ev.aEstado}
                    </span>
                    {ev.usuario && <span className="text-mc-grey">{ev.usuario}</span>}
                    {ev.motivo && <span className="w-full italic text-mc-grey">{ev.motivo}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <Comentarios recId={rec.id} estado={rec.estado} responsable={rec.responsable} />
        </div>
      </aside>
    </div>,
    document.body,
  );
}
