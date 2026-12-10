/**
 * Diálogo antes de cerrar una recomendación. Al descartarla pide el motivo (obligatorio); al pasarla a «hecha» ofrece
 * dejar un comentario (opcional: se puede confirmar en blanco). El comentario va firmado por el responsable de la tarjeta;
 * si no tiene, se pide elegir quién comenta.
 */
import { useState } from 'react';
import { createPortal } from 'react-dom';
import type { Responsable } from '@/lib/database.types';
import { Boton } from '@/components/shared/Ui';
import { ElegirAutor } from './Comentarios';

type Modo = 'descartada' | 'hecha';

const TEXTOS: Record<Modo, { titulo: string; etiqueta: string; placeholder: string; boton: string }> = {
  descartada: {
    titulo: 'Descartar recomendación',
    etiqueta: 'Motivo',
    placeholder: 'Por ejemplo: la campaña se pausó, el cliente no lo aprueba, ya no aplica…',
    boton: 'Descartar',
  },
  hecha: {
    titulo: 'Marcar como hecha',
    etiqueta: 'Comentario (opcional)',
    placeholder: 'Por ejemplo: se cargó con un cambio, quedó una parte pendiente, se aplicó el 12/12…',
    boton: 'Marcar como hecha',
  },
};

export default function MotivoDescarte({
  titulo,
  modo = 'descartada',
  responsable = null,
  onCancelar,
  onConfirmar,
}: {
  titulo: string;
  modo?: Modo;
  /** Responsable de la tarjeta: firma el comentario de «hecha». */
  responsable?: Responsable | null;
  onCancelar: () => void;
  /** En «hecha» el texto llega vacío si no se escribió nada; `autor` firma el comentario. */
  onConfirmar: (texto: string, autor: Responsable | null) => void;
}) {
  const [texto, setTexto] = useState('');
  const [autorElegido, setAutorElegido] = useState<Responsable | null>(null);
  const t = TEXTOS[modo];
  const obligatorio = modo === 'descartada';
  const pideAutor = !obligatorio && !!texto.trim() && !responsable;
  const autor = responsable ?? autorElegido;
  const listo = obligatorio ? !!texto.trim() : !pideAutor || !!autorElegido;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-mc-fuerte/40 p-4" role="dialog" aria-modal="true">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (listo) onConfirmar(texto.trim(), autor);
        }}
        className="w-full max-w-md rounded-card bg-mc-sup p-5 shadow-card animate-fade-in"
      >
        <h3 className="text-base">{t.titulo}</h3>
        <p className="mt-1 text-sm text-mc-grey">{titulo}</p>
        {!obligatorio && <p className="mt-3 text-sm text-mc-ink">¿Querés dejar un comentario antes de marcarla como hecha?</p>}
        <label className="mt-4 block text-xs font-semibold uppercase tracking-[0.12em] text-mc-grey" htmlFor="motivo">
          {t.etiqueta}
        </label>
        <textarea
          id="motivo"
          autoFocus
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={3}
          placeholder={t.placeholder}
          className="mt-1 w-full rounded-lg border border-mc-hair bg-mc-sup px-3 py-2 text-sm focus:border-mc-blue focus:outline-none"
        />
        {pideAutor && (
          <div className="mt-2">
            <ElegirAutor valor={autorElegido} onChange={setAutorElegido} />
          </div>
        )}
        {!obligatorio && !!texto.trim() && responsable && <p className="mt-1 text-[12px] text-mc-grey">Comenta {responsable}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <Boton onClick={onCancelar}>Cancelar</Boton>
          <Boton tipo={obligatorio ? 'peligro' : 'primario'} type="submit" disabled={!listo}>
            {!obligatorio && !texto.trim() ? 'Marcar sin comentario' : t.boton}
          </Boton>
        </div>
      </form>
    </div>,
    document.body,
  );
}
