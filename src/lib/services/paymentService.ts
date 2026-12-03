import { supabase } from '@/lib/supabase';

export interface Payment {
  id?: string;
  vente_id: string;
  montant: number;
  date: string;
  mode: 'espèces' | 'virement' | 'chèque' | 'Wave' | 'Orange Money' | 'autre';
  reference_transaction?: string;
  note?: string;
}

export const paymentService = {
  /**
   * Enregistrer un paiement
   */
  async create(payment: Payment, userId: string): Promise<any> {
    const { data, error } = await supabase
      .from('paiements')
      .insert({
        ...payment,
        created_by: userId,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Récupérer les paiements d'une facture
   */
  async getByVenteId(venteId: string): Promise<Payment[]> {
    const { data, error } = await supabase
      .from('paiements')
      .select('*')
      .eq('vente_id', venteId)
      .order('date', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  /**
   * Calculer le total payé pour une facture
   */
  async getTotalPaye(venteId: string): Promise<number> {
    const { data, error } = await supabase
      .from('paiements')
      .select('montant')
      .eq('vente_id', venteId);

    if (error) throw error;
    return (data || []).reduce((sum, p) => sum + p.montant, 0);
  },

  /**
   * Mettre à jour le statut de la facture après paiement
   */
  async updateFactureStatut(venteId: string, totalTTC: number): Promise<void> {
    const totalPaye = await this.getTotalPaye(venteId);
    const resteAPayer = totalTTC - totalPaye;

    let nouveauStatut: string;
    if (resteAPayer <= 0) {
      nouveauStatut = 'payee';
    } else if (totalPaye > 0) {
      nouveauStatut = 'partiellement_payee';
    } else {
      // Le statut reste inchangé si aucun paiement
      return;
    }

    const { error } = await supabase
      .from('ventes')
      .update({ statut: nouveauStatut })
      .eq('id', venteId);

    if (error) throw error;
  },
};
