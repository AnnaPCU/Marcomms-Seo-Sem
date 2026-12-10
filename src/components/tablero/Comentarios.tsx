/**
 * Zona de comentarios de una tarjeta, al pie del detalle. En «en proceso» se pueden agregar (opcional); en todas las
 * columnas se ven los que haya, incluido el que se dejó al pasarla a «hecha», y cualquiera se puede editar o borrar.
 * Cada comentario va firmado por el responsable de la tarjeta; si la tarjeta no tiene, se pide elegir quién comenta.
 */
import { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import type { Estado, Responsable } from '@/lib/database.types';
import { ESTADO_BY_ID, RESPONSABLES } from '@/constants/estados';
import { agregarComentario, borrarComentario, editarComentario, listarComentarios, type Comentario } from '@/services/recomendaciones';
import { Boton } from '@/components/shared/Ui';
import { fechaHora } from '@/utils/formato';
import { mensajeError } from '@/utils/errores';

const esResponsable = (u: string | null): u is Responsable => !!u && (RESPONSABLES as string[]).includes(u);

const CAMPO = 'w-full rounded-lg border border-mc-hair bg-mc-sup px-3 py-2 text-sm focus:border-mc-blue focus:outline-none';

/** Elegir quién firma el comentario cuando la tarjeta no tiene responsable. */
export function ElegirAutor({ valor, onChange }: { valor: Responsable | null; onChange: (r: Responsable | null) => void }) {
  return (
    <label className="flex items-center gap-2 text-[12px] text-mc-grey">
      ¿Quién comenta?
      <select
        aria-label="Quién comenta"
        required
        value={valor ?? ''}
        onChange={(e) => onChange((e.target.value || null) as Responsable | null)}
        className={`rounded-md border bg-mc-sup py-1 pl-2 pr-7 text-[13px] focus:border-mc-blue focus:outline-none ${valor ? 'border-mc-hair text-mc-navy' : 'border-mc-blue text-mc-grey'}`}
      >
        <option value="">Elegir…</option>
        {RESPONSABLES.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>
    </label>
  );
}

function ItemComentario({ c, onCambio, onError }: { c: Comentario; onCambio: () => void; onError: (m: string) => void }) {
  const [editando, setEditando] = useState(false);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);
  const [texto, setTexto] = useState(c.texto);
  const [autor, setAutor] = useState<Responsable | null>(esResponsable(c.usuario) ? c.usuario : null);
  const [ocupado, setOcupado] = useState(false);

  async function correr(accion: () => Promise<void>) {
    setOcupado(true);
    try {
      await accion();
      setEditando(false);
      setConfirmarBorrado(false);
      onCambio();
    } catch (e) {
      onError(mensajeError(e));
    } finally {
      setOcupado(false);
    }
  }

  if (editando) {
    return (
      <li className="rounded-lg border border-mc-blue bg-mc-sup px-3 py-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (texto.trim() && autor) void correr(() => editarComentario(c.id, texto, autor));
          }}
        >
          <textarea aria-label="Editar comentario" autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} className={CAMPO} />
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <ElegirAutor valor={autor} onChange={setAutor} />
            <div className="flex gap-2">
              <Boton
                onClick={() => {
                  setTexto(c.texto);
                  setEditando(false);
                }}
              >
                Cancelar
              </Boton>
              <Boton tipo="primario" type="submit" disabled={!texto.trim() || !autor || ocupado}>
                {ocupado ? 'Guardando…' : 'Guardar'}
              </Boton>
            </div>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="group rounded-lg border border-mc-hair bg-mc-tint/50 px-3 py-2">
      <div className="flex items-start gap-2">
        <p className="flex-1 whitespace-pre-line text-mc-ink">{c.texto}</p>
        {!confirmarBorrado && (
          <div className="flex shrink-0 gap-1 text-mc-grey">
            <button type="button" aria-label="Editar comentario" title="Editar" onClick={() => setEditando(true)} className="rounded p-1 hover:bg-mc-sup hover:text-mc-blue">
              <Pencil size={13} />
            </button>
            <button type="button" aria-label="Borrar comentario" title="Borrar" onClick={() => setConfirmarBorrado(true)} className="rounded p-1 hover:bg-mc-sup hover:text-red-700">
              <Trash2 size={13} />
            </button>
          </div>
        )}
      </div>
      <p className="mt-1 text-[11px] text-mc-grey">
        {fechaHora(c.creadoEn)}
        {c.estado ? ` · ${ESTADO_BY_ID[c.estado as Estado]?.label ?? c.estado}` : ''}
        {esResponsable(c.usuario) ? ` · ${c.usuario}` : ' · Sin autor'}
      </p>
      {confirmarBorrado && (
        <div className="mt-2 flex flex-wrap items-center justify-end gap-2 text-[12px]">
          <span className="text-mc-ink">¿Borrar este comentario?</span>
          <Boton onClick={() => setConfirmarBorrado(false)}>No</Boton>
          <Boton tipo="peligro" disabled={ocupado} onClick={() => void correr(() => borrarComentario(c.id))}>
            {ocupado ? 'Borrando…' : 'Borrar'}
          </Boton>
        </div>
      )}
    </li>
  );
}

export default function Comentarios({ recId, estado, responsable }: { recId: string; estado: Estado; responsable: Responsable | null }) {
  const [lista, setLista] = useState<Comentario[]>([]);
  const [texto, setTexto] = useState('');
  const [autorElegido, setAutorElegido] = useState<Responsable | null>(null);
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
  const autor = responsable ?? autorElegido;
  const refrescar = () => {
    setError(null);
    setTick((t) => t + 1);
  };

  async function guardar() {
    if (!texto.trim() || !autor) return;
    setGuardando(true);
    try {
      await agregarComentario(recId, texto, estado, autor);
      setTexto('');
      refrescar();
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
            <ItemComentario key={`${c.id}-${c.texto}-${c.usuario}`} c={c} onCambio={refrescar} onError={setError} />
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
            className={CAMPO}
          />
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            {responsable ? (
              <span className="text-[12px] text-mc-grey">Comenta {responsable}</span>
            ) : (
              <ElegirAutor valor={autorElegido} onChange={setAutorElegido} />
            )}
            <Boton type="submit" disabled={!texto.trim() || !autor || guardando}>
              {guardando ? 'Guardando…' : 'Comentar'}
            </Boton>
          </div>
        </form>
      )}
      {error && <p className="mt-1 text-[12px] text-red-700">No se pudo guardar: {error}</p>}
    </section>
  );
}
