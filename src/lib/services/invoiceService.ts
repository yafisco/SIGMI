import { supabase } from '@/lib/supabase';
import { entiteService } from './entiteService';
import { amountToWords } from './numberToWords';
import type { EntiteEmettrice } from '@/types';

/**
 * Service pour la gestion des factures
 */

export type TypeDocument = 'facture' | 'proforma' | 'avoir';
export type StatutFacture = 'brouillon' | 'emise' | 'partiellement_payee' | 'payee' | 'en_retard' | 'annulee';

export interface InvoiceLine {
  id?: string;
  produit_id?: string | null;
  designation: string;
  description?: string;
  dimensions?: string;
  quantite: number;
  prix_unitaire: number;
  remise_pourcentage?: number;
  tva_pourcentage: number;
  total_ht: number;
}

export interface InvoiceTotals {
  sous_total_ht: number;
  remise_globale: number;
  total_ht: number;
  tva_par_taux: { taux: number; montant: number }[];
  total_ttc: number;
  montant_en_lettres: string;
}

export interface Invoice {
  id?: string;
  entite_emettrice_id: string;
  type_document: TypeDocument;
  numero_facture?: string;
  client_id: string;
  pole?: string;
  date_facture: string;
  date_echeance?: string;
  reference?: string;
  reference_devis?: string;
  notes_client?: string;
  notes_internes?: string;
  statut: StatutFacture;
  lignes: InvoiceLine[];
  totaux: InvoiceTotals;
}

export const invoiceService = {
  /**
   * Calculer les totaux d'une facture
   */
  calculerTotaux(lignes: InvoiceLine[], remise_globale_pourcentage: number = 0): InvoiceTotals {
    let sous_total_ht = 0;
    const tva_par_taux: Map<number, number> = new Map();

    lignes.forEach(ligne => {
      sous_total_ht += ligne.total_ht;
      const tva_montant = ligne.total_ht * (ligne.tva_pourcentage / 100);
      tva_par_taux.set(
        ligne.tva_pourcentage,
        (tva_par_taux.get(ligne.tva_pourcentage) || 0) + tva_montant
      );
    });

    const remise_globale = sous_total_ht * (remise_globale_pourcentage / 100);
    const total_ht = sous_total_ht - remise_globale;

    const total_tva = Array.from(tva_par_taux.values()).reduce((a, b) => a + b, 0);
    const total_ttc = total_ht + total_tva;

    return {
      sous_total_ht,
      remise_globale,
      total_ht,
      tva_par_taux: Array.from(tva_par_taux.entries()).map(([taux, montant]) => ({ taux, montant })),
      total_ttc,
      montant_en_lettres: amountToWords(Math.round(total_ttc)),
    };
  },

  /**
   * Générer un numéro de facture
   * Format : [PRÉFIXE]-[TYPE]-AAAA-0001
   * Une séquence par entité, par type et par année
   */
  async genererNumeroFacture(
    entiteEmettrice: EntiteEmettrice,
    typeDocument: TypeDocument,
    annee: number
  ): Promise<string> {
    const prefixe = entiteEmettrice.prefixe;
    const typeCode = typeDocument === 'facture' ? 'FAC' : typeDocument === 'proforma' ? 'PF' : 'AV';

    // Récupérer le dernier numéro pour cette entité, ce type et cette année
    const { data: dernierNumero } = await supabase
      .from('ventes')
      .select('numero_facture')
      .eq('entite_emettrice_id', entiteEmettrice.id)
      .eq('type_document', typeDocument)
      .like('numero_facture', `${prefixe}-${typeCode}-${annee}-%`)
      .order('numero_facture', { ascending: false })
      .limit(1)
      .single();

    let numeroSequence = 1;
    if (dernierNumero && dernierNumero.numero_facture) {
      const match = dernierNumero.numero_facture.match(/-(\d+)$/);
      if (match) {
        numeroSequence = parseInt(match[1], 10) + 1;
      }
    }

    return `${prefixe}-${typeCode}-${annee}-${String(numeroSequence).padStart(4, '0')}`;
  },

  /**
   * Vérifier si une facture est immuable (émise et non annulée)
   */
  estImmutible(facture: any): boolean {
    return facture.statut === 'emise' ||
           facture.statut === 'partiellement_payee' ||
           facture.statut === 'payee' ||
           facture.statut === 'en_retard';
  },

  /**
   * Créer une facture
   */
  async create(facture: Invoice, userId: string): Promise<any> {
    // Générer le numéro si ce n'est pas un brouillon
    let numero_facture = facture.numero_facture;
    if (facture.statut !== 'brouillon' && !numero_facture) {
      const entite = await entiteService.getById(facture.entite_emettrice_id);
      if (!entite) throw new Error('Entité émettrice introuvable');
      const annee = new Date(facture.date_facture).getFullYear();
      numero_facture = await this.genererNumeroFacture(entite, facture.type_document, annee);
    }

    // Créer la facture
    const { data: vente, error: venteError } = await supabase
      .from('ventes')
      .insert({
        entite_emettrice_id: facture.entite_emettrice_id,
        type_document: facture.type_document,
        numero_facture: numero_facture || 'BROUILLON',
        client_id: facture.client_id,
        pole: facture.pole,
        date: facture.date_facture,
        date_echeance: facture.date_echeance,
        reference: facture.reference,
        reference_devis: facture.reference_devis,
        notes_client: facture.notes_client,
        notes_internes: facture.notes_internes,
        statut: facture.statut,
        total: facture.totaux.total_ttc,
        created_by: userId,
      })
      .select()
      .single();

    if (venteError) throw venteError;

    // Créer les lignes
    const lignesToInsert = facture.lignes.map(ligne => ({
      vente_id: vente.id,
      produit_id: ligne.produit_id,
      designation: ligne.designation,
      description: ligne.description,
      dimensions: ligne.dimensions,
      quantite: ligne.quantite,
      prix_unitaire: ligne.prix_unitaire,
      total: ligne.total_ht,
    }));

    const { error: lignesError } = await supabase
      .from('lignes_vente')
      .insert(lignesToInsert);

    if (lignesError) throw lignesError;

    return vente;
  },

  /**
   * Mettre à jour une facture (seulement si brouillon)
   */
  async update(id: string, facture: Partial<Invoice>, userId: string): Promise<any> {
    // Vérifier que la facture est modifiable
    const { data: existing } = await supabase
      .from('ventes')
      .select('statut')
      .eq('id', id)
      .single();

    if (!existing) throw new Error('Facture introuvable');
    if (this.estImmutible(existing)) {
      throw new Error('Une facture émise ne peut pas être modifiée');
    }

    // Mettre à jour la facture
    const { data, error } = await supabase
      .from('ventes')
      .update({
        date_echeance: facture.date_echeance,
        reference: facture.reference,
        notes_client: facture.notes_client,
        notes_internes: facture.notes_internes,
        total: facture.totaux?.total_ttc,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Si des lignes sont fournies, les mettre à jour
    if (facture.lignes) {
      // Supprimer les anciennes lignes
      await supabase.from('lignes_vente').delete().eq('vente_id', id);

      // Insérer les nouvelles lignes
      const lignesToInsert = facture.lignes.map(ligne => ({
        vente_id: id,
        produit_id: ligne.produit_id,
        designation: ligne.designation,
        description: ligne.description,
        dimensions: ligne.dimensions,
        quantite: ligne.quantite,
        prix_unitaire: ligne.prix_unitaire,
        total: ligne.total_ht,
      }));

      const { error: lignesError } = await supabase
        .from('lignes_vente')
        .insert(lignesToInsert);

      if (lignesError) throw lignesError;
    }

    return data;
  },

  /**
   * Convertir un devis en facture
   */
  async convertirDevisEnFacture(devisId: string, userId: string): Promise<any> {
    // Récupérer le devis
    const { data: devis, error: devisError } = await supabase
      .from('devis')
      .select('*, clients(*), lignes_devis(*)')
      .eq('id', devisId)
      .single();

    if (devisError) throw devisError;
    if (!devis) throw new Error('Devis introuvable');

    // Récupérer l'entité par défaut
    const entite = await entiteService.getDefault();
    if (!entite) throw new Error('Aucune entité émettrice par défaut');

    // Créer la facture
    const facture: Invoice = {
      entite_emettrice_id: entite.id,
      type_document: 'facture',
      client_id: devis.client_id,
      pole: devis.pole,
      date_facture: new Date().toISOString(),
      reference: devis.reference,
      reference_devis: devis.numero,
      notes_client: devis.notes,
      statut: 'brouillon',
      lignes: devis.lignes_devis.map((ligne: any) => ({
        produit_id: ligne.produit_id,
        designation: ligne.designation,
        description: ligne.description,
        dimensions: ligne.dimensions,
        quantite: ligne.quantite,
        prix_unitaire: ligne.prix_unitaire,
        tva_pourcentage: ligne.tva_pourcentage || 18,
        total_ht: ligne.total,
      })),
      totaux: this.calculerTotaux(
        devis.lignes_devis.map((ligne: any) => ({
          designation: ligne.designation,
          quantite: ligne.quantite,
          prix_unitaire: ligne.prix_unitaire,
          tva_pourcentage: ligne.tva_pourcentage || 18,
          total_ht: ligne.total,
        })),
        devis.remise_pourcentage || 0
      ),
    };

    return this.create(facture, userId);
  },
};
