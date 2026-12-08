import { supabase } from '@/lib/supabase';
import { entiteService } from './entiteService';

/**
 * Service pour les bordereaux de livraison (BL)
 */
export const blService = {
  /**
   * Générer un numéro de BL
   * Format : [PRÉFIXE]-BL-AAAA-NNNN
   * Une séquence par entité émettrice et par année
   */
  async genererNumeroBL(entiteEmettriceId: string, annee?: number): Promise<string> {
    const entite = await entiteService.getById(entiteEmettriceId);
    if (!entite) throw new Error('Entité émettrice introuvable');

    const anneeCourante = annee ?? new Date().getFullYear();
    const { data: dernierNumero } = await supabase
      .from('bons_livraison')
      .select('numero')
      .eq('entite_emettrice_id', entiteEmettriceId)
      .like('numero', `${entite.prefixe}-BL-${anneeCourante}-%`)
      .order('numero', { ascending: false })
      .limit(1)
      .maybeSingle();

    let numeroSequence = 1;
    if (dernierNumero?.numero) {
      const match = dernierNumero.numero.match(/-(\d+)$/);
      if (match) {
        numeroSequence = parseInt(match[1], 10) + 1;
      }
    }

    return `${entite.prefixe}-BL-${anneeCourante}-${String(numeroSequence).padStart(4, '0')}`;
  },
};
