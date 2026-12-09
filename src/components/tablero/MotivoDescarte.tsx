/**
 * Diálogo antes de cerrar una recomendación. Al descartarla pide el motivo (obligatorio); al pasarla a «hecha» ofrece
 * dejar un comentario (opcional: se puede confirmar en blanco).
 */
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Boton } from '@/components/shared/Ui';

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
  onCancelar,
  onConfirmar,
}: {
  titulo: string;
  modo?: Modo;
  onCancelar: () => void;
  /** En «hecha» llega vacío si no se escribió nada. */
  onConfirmar: (texto: string) => void;
}) {
  const [texto, setTexto] = useState('');
  const t = TEXTOS[modo];
  const obligatorio = modo === 'descartada';
  const listo = !obligatorio || !!texto.trim();
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-mc-fuerte/40 p-4" role="dialog" aria-modal="true">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (listo) onConfirmar(texto.trim());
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
