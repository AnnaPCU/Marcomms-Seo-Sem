/** Selector del responsable de una tarjeta SEM: Tomas Misrahi, Felipe Señorans o nadie (por defecto). */
import { UserRound } from 'lucide-react';
import type { Responsable } from '@/lib/database.types';
import { RESPONSABLES } from '@/constants/estados';

export default function SelectorResponsable({
  valor,
  onChange,
  compacto,
}: {
  valor: Responsable | null;
  onChange?: (r: Responsable | null) => void;
  /** En la tarjeta del tablero: más chico y sin que el clic abra el detalle ni empiece a arrastrar. */
  compacto?: boolean;
}) {
  const tamano = compacto ? 'text-[11px] py-0.5 pl-1 pr-5' : 'text-[13px] py-1 pl-2 pr-7';
  if (!onChange) {
    return (
      <span className={`inline-flex items-center gap-1 text-mc-grey ${compacto ? 'text-[11px]' : 'text-[13px]'}`}>
        <UserRound size={compacto ? 11 : 13} />
        {valor ?? 'Sin responsable'}
      </span>
    );
  }
  const parar = (e: React.SyntheticEvent) => e.stopPropagation();
  return (
    <label className="inline-flex items-center gap-1 text-mc-grey" onPointerDown={parar} onClick={parar} onKeyDown={parar}>
      <UserRound size={compacto ? 11 : 13} aria-hidden />
      <span className="sr-only">Responsable</span>
      <select
        aria-label="Responsable"
        value={valor ?? ''}
        onChange={(e) => onChange((e.target.value || null) as Responsable | null)}
        className={`max-w-[150px] cursor-pointer rounded-md border border-mc-hair bg-mc-sup ${tamano} ${valor ? 'text-mc-navy' : 'text-mc-grey'} focus:border-mc-blue focus:outline-none`}
      >
        <option value="">Sin responsable</option>
        {RESPONSABLES.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>
    </label>
  );
}
