/**
 * Zona de comentarios de una tarjeta, al pie del detalle. En «en proceso» se pueden agregar (opcional); en las demás
 * columnas se muestran los que haya, incluido el que se dejó al pasarla a «hecha».
 */
import { useEffect, useState } from 'react';
import type { Estado } from '@/lib/database.types';
import { ESTADO_BY_ID } from '@/constants/estados';
import { agregarComentario, listarComentarios, type Comentario } from '@/services/recomendaciones';
import { Boton } from '@/components/shared/Ui';
import { fechaHora } from '@/utils/formato';
import { mensajeError } from '@/utils/errores';

export default function Comentarios({ recId, estado }: { recId: string; estado: Estado }) {
  const [lista, setLista] = useState<Comentario[]>([]);
  const [texto, setTexto] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let vivo = true;
    listarComentarios(recId)
      .then((c) => vivo && setLista(c))
      .catch((e: unknown) => vivo && setError(mensajeError(e)));
    return () => {
      vivo = false;
    };
  }, [recId, estado, tick]);

  const editable = estado === 'en_proceso';
  if (!editable && lista.length === 0) return null;

  async function guardar() {
    if (!texto.trim()) return;
    setGuardando(true);
    try {
      await agregarComentario(recId, texto, estado, 'Equipo MarComms');
      setTexto('');
      setError(null);
      setTick((t) => t + 1);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section>
      <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-mc-grey">Comentarios{editable ? ' (opcional)' : ''}</h3>
      {lista.length > 0 && (
        <ul className="mb-2 space-y-1.5 text-[13px]">
          {lista.map((c) => (
            <li key={c.id} className="rounded-lg border border-mc-hair bg-mc-tint/50 px-3 py-2">
              <p className="whitespace-pre-line text-mc-ink">{c.texto}</p>
              <p className="mt-1 text-[11px] text-mc-grey">
                {fechaHora(c.creadoEn)}
                {c.estado ? ` · ${ESTADO_BY_ID[c.estado as Estado]?.label ?? c.estado}` : ''}
                {c.usuario ? ` · ${c.usuario}` : ''}
              </p>
            </li>
          ))}
        </ul>
      )}
      {editable && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void guardar();
          }}
        >
          <textarea
            aria-label="Nuevo comentario"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={2}
            placeholder="Un avance, una duda, algo que falta…"
            className="w-full rounded-lg border border-mc-hair bg-mc-sup px-3 py-2 text-sm focus:border-mc-blue focus:outline-none"
          />
          <div className="mt-1.5 flex justify-end">
            <Boton type="submit" disabled={!texto.trim() || guardando}>
              {guardando ? 'Guardando…' : 'Comentar'}
            </Boton>
          </div>
        </form>
      )}
      {error && <p className="mt-1 text-[12px] text-red-700">No se pudo guardar: {error}</p>}
    </section>
  );
}
