/**
 * Politiques de permissions pour les factures
 * Basées sur le statut de la facture
 */

import type { StatutFacture } from '@/lib/services/invoiceService';

export const invoicePolicy = {
  /**
   * Vérifier si un utilisateur peut modifier une facture
   */
  peutModifier(statut: StatutFacture, userRole: string): boolean {
    // Seuls les brouillons peuvent être modifiés
    if (statut !== 'brouillon') return false;

    // Admins et DG peuvent toujours modifier
    if (userRole === 'admin' || userRole === 'direction_generale') return true;

    // Commerciaux et responsables de pôle peuvent modifier les brouillons
    if (userRole === 'commercial' || userRole === 'responsable_pole') return true;

    return false;
  },

  /**
   * Vérifier si un utilisateur peut supprimer une facture
   */
  peutSupprimer(statut: StatutFacture, userRole: string): boolean {
    // Seuls les brouillons peuvent être supprimés
    if (statut !== 'brouillon') return false;

    // Seuls les admins et DG peuvent supprimer
    return userRole === 'admin' || userRole === 'direction_generale';
  },

  /**
   * Vérifier si un utilisateur peut émettre une facture
   */
  peutEmettre(userRole: string): boolean {
    // Admins, DG, commerciaux et responsables de pôle peuvent émettre
    return ['admin', 'direction_generale', 'commercial', 'responsable_pole'].includes(userRole);
  },

  /**
   * Vérifier si un utilisateur peut enregistrer un paiement
   */
  peutEnregistrerPaiement(userRole: string): boolean {
    // Admins, DG et finance peuvent enregistrer des paiements
    return ['admin', 'direction_generale', 'finance_comptabilite'].includes(userRole);
  },

  /**
   * Vérifier si un utilisateur peut créer un avoir
   */
  peutCreerAvoir(userRole: string): boolean {
    // Seuls les admins et DG peuvent créer des avoirs
    return userRole === 'admin' || userRole === 'direction_generale';
  },

  /**
   * Vérifier si un utilisateur peut convertir une proforma en facture
   */
  peutConvertirProforma(userRole: string): boolean {
    // Admins, DG, commerciaux et responsables de pôle peuvent convertir
    return ['admin', 'direction_generale', 'commercial', 'responsable_pole'].includes(userRole);
  },
};
