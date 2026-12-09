/**
 * Tipos de la base (esquema seo_sem). PROVISORIOS, escritos a mano a partir de supabase/migrations/0001_esquema.sql.
 * Cuando el proyecto de Supabase exista, se reemplazan por los generados:
 *   supabase gen types typescript --project-id cogdfbonpvvuzhurmvlq --schema seo_sem > src/lib/database.types.ts
 * Mantener la misma forma (Database.seo_sem.Tables.<tabla>.Row/Insert/Update) para que el reemplazo sea transparente.
 */
export type Marca = 'CU' | 'PS' | 'PCU';
export type Tipo = 'SEM' | 'SEO';
export type Prioridad = 'alta' | 'media' | 'baja';
export type Estado = 'propuesta' | 'en_proceso' | 'hecha' | 'descartada';
/** Responsable de una tarjeta SEM (migración 0008). */
export type Responsable = 'Tomas Misrahi' | 'Felipe Señorans';
export type Fuente = 'search_console' | 'google_ads';
/** Cuenta de Google Ads: la actual (en pesos, desde jul 2026) o la anterior «Peterson Technologies» (en euros, feb–jul 2026). */
export type Cuenta = 'actual' | 'anterior';

type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export type CampanaRow = {
  id: string; ads_id: string | null; nombre: string; marca: Marca; unidad: string; estado: string;
  presupuesto_dia: number | null; creada_en_cuenta: boolean | null; cuenta: Cuenta; created_at: string; updated_at: string;
}
export type GrupoRow = {
  id: string; campana_id: string; ads_id: string | null; nombre: string; estado: string; created_at: string; updated_at: string;
}
export type RecomendacionRow = {
  id: string; clave: string; marca: Marca; tipo: Tipo; campana_id: string | null; grupo_id: string | null;
  sitio: string | null; pagina: string | null; titulo: string; detalle: string; evidencia: Json; prioridad: Prioridad;
  estado: Estado; mes_alta: string; mes_cierre: string | null; motivo_descarte: string | null; verificada_api: boolean;
  verificada_en: string | null; origen: string | null; orden: number; actualizada_por: string | null;
  responsable: Responsable | null; created_at: string; updated_at: string;
}
/** Comentario libre de una tarjeta (zona de comentarios de «en proceso» y el opcional al pasar a «hecha»). */
export type RecomendacionComentarioRow = {
  id: string; recomendacion_id: string; texto: string; estado: string | null; usuario: string | null; created_at: string;
}
export type RecomendacionEventoRow = {
  id: string; recomendacion_id: string; de_estado: string | null; a_estado: string; motivo: string | null; usuario: string | null; created_at: string;
}
export type ExtraccionRow = {
  id: string; fuente: Fuente; corrida_en: string; desde: string | null; hasta: string | null; filas: number | null; detalle: Json; created_at: string;
}
export type MetricaMesRow = {
  id: string; campana_id: string; mes: string; desde: string | null; hasta: string | null; dias: number | null; coste: number; clics: number; impresiones: number; conversiones: number;
  moneda_original: string | null; coste_original: number | null; tipo_cambio: number | null; created_at: string; updated_at: string;
}
export type MetricaGrupoMesRow = {
  id: string; grupo_id: string; campana_id: string; mes: string; coste: number; clics: number; impresiones: number; conversiones: number; created_at: string; updated_at: string;
}

export type MetricaDiaRow = {
  id: string; campana_id: string; fecha: string; coste: number; clics: number; impresiones: number; conversiones: number; created_at: string; updated_at: string;
}

/** Historial de cambios de Google Ads (change_event), para la vista «Impacto». */
export type CambioAdsRow = {
  evento_id: string; campana_id: string; fecha: string; recurso: string; operacion: string; grupo: string | null; origen: string | null;
  campos: string | null; detalle: Json; resumen: string; created_at: string;
}

export type Ga4SitioMesRow = {
  id: string; sitio: string; marca: Marca; nombre: string; propiedad: string; mes: string; desde: string; hasta: string; dias: number;
  datos: Json; created_at: string; updated_at: string;
}

type Tabla<R> = { Row: R; Insert: Partial<R>; Update: Partial<R>; Relationships: never[] };

export interface Database {
  seo_sem: {
    Tables: {
      campanas: Tabla<CampanaRow>;
      grupos: Tabla<GrupoRow>;
      recomendaciones: Tabla<RecomendacionRow>;
      recomendacion_eventos: Tabla<RecomendacionEventoRow>;
      recomendacion_comentarios: Tabla<RecomendacionComentarioRow>;
      extracciones: Tabla<ExtraccionRow>;
      metricas_mes: Tabla<MetricaMesRow>;
      metricas_grupo_mes: Tabla<MetricaGrupoMesRow>;
      metricas_dia: Tabla<MetricaDiaRow>;
      ga4_sitio_mes: Tabla<Ga4SitioMesRow>;
      cambios_ads: Tabla<CambioAdsRow>;
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}
