'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus, Trash2, Package, FileText, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/PageHeader';
import PoleSelector from '@/components/PoleSelector';
import ClientSelector from '@/components/ClientSelector';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/utils/errorHandler';
import { entiteService } from '@/lib/services/entiteService';
import type { EntiteEmettrice } from '@/types';
import Swal from 'sweetalert2';
import { SWEETALERT_CONFIG } from '@/lib/constants';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import type { Pole } from '@/types';

interface LigneFacture {
  id: string;
  type: 'produit' | 'prestation';
  produit_id?: string;
  designation_prestation?: string;
  quantite: number;
  prix_unitaire: number;
}

export default function CreateVentePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [clients, setClients] = useState<{ id: string; nom: string }[]>([]);
  const [produits, setProduits] = useState<{ id: string; designation: string; prix_fcfa?: number; stock_actuel?: number }[]>([]);
  const [entites, setEntites] = useState<EntiteEmettrice[]>([]);
  const [selectedClient, setSelectedClient] = useState('');
  const [selectedEntite, setSelectedEntite] = useState('');
  const [selectedTypeDocument] = useState<'facture'>('facture'); // Toujours facture
  const [selectedPole, setSelectedPole] = useState<Pole | 'all' | null>(user?.pole || 'all');
  const [lignes, setLignes] = useState<LigneFacture[]>([]);
  const [loading, setLoading] = useState(false);
  const [newLigneType, setNewLigneType] = useState<'produit' | 'prestation'>('produit');
  const [newLigneProduit, setNewLigneProduit] = useState('');
  const [newLigneDesignation, setNewLigneDesignation] = useState('');
  const [newLigneQuantite, setNewLigneQuantite] = useState(1);
  const [newLignePrix, setNewLignePrix] = useState(0);
  const [dateEcheance, setDateEcheance] = useState('');
  const [reference, setReference] = useState('');
  const [notesClient, setNotesClient] = useState('');
  const [notesInternes, setNotesInternes] = useState('');

  useEffect(() => {
    async function fetchData() {
      const [clientsData, produitsData, entitesData] = await Promise.all([
        supabase.from('clients').select('id, nom').eq('statut', 'client').order('nom'),
        supabase.from('produits').select('id, designation, prix_fcfa, stock_actuel, actif').order('designation'),
        entiteService.getAll(),
      ]);
      setClients(clientsData.data || []);
      // Filtrer les produits inactifs côté client pour afficher tous les produits
      setProduits(produitsData.data || []);
      setEntites(entitesData);

      // Toujours GROUP MI (id de l'entité avec nom GROUP MI)
      const groupMiEntite = entitesData.find(e => e.nom === 'GROUP MI');
      if (groupMiEntite) setSelectedEntite(groupMiEntite.id);
    }
    fetchData();
  }, []);

  const addLigne = () => {
    if (newLigneType === 'produit' && !newLigneProduit) {
      Swal.fire({
        title: 'Erreur',
        text: 'Veuillez sélectionner un produit',
        icon: 'error',
        confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });
      return;
    }

    if (newLigneType === 'prestation' && !newLigneDesignation) {
      Swal.fire({
        title: 'Erreur',
        text: 'Veuillez saisir une désignation',
        icon: 'error',
        confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });
      return;
    }

    if (newLigneType === 'produit') {
      const produit = produits.find(p => p.id === newLigneProduit);
      if (!produit) return;

      // Vérifier le stock
      if (produit.stock_actuel !== undefined && produit.stock_actuel < newLigneQuantite) {
        Swal.fire({
          title: 'Stock insuffisant',
          text: `Stock disponible : ${produit.stock_actuel}. Quantité demandée : ${newLigneQuantite}`,
          icon: 'error',
          confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
        return;
      }

      setLignes([
        ...lignes,
        {
          id: Date.now().toString(),
          type: 'produit',
          produit_id: newLigneProduit,
          quantite: newLigneQuantite,
          prix_unitaire: produit.prix_fcfa || 0,
        },
      ]);
    } else {
      setLignes([
        ...lignes,
        {
          id: Date.now().toString(),
          type: 'prestation',
          designation_prestation: newLigneDesignation,
          quantite: newLigneQuantite,
          prix_unitaire: newLignePrix,
        },
      ]);
    }

    // Reset form
    setNewLigneProduit('');
    setNewLigneDesignation('');
    setNewLigneQuantite(1);
    setNewLignePrix(0);
  };

  const removeLigne = (id: string) => {
    setLignes(lignes.filter(l => l.id !== id));
  };

  const total = lignes.reduce((sum, l) => sum + (l.prix_unitaire * l.quantite), 0);

  const handleSave = async () => {
    if (!selectedClient || lignes.length === 0) {
      await Swal.fire({
        title: 'Erreur',
        text: 'Veuillez sélectionner un client et ajouter au moins une ligne',
        icon: 'error',
        confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });
      return;
    }

    if (!selectedPole || selectedPole === 'all') {
      await Swal.fire({
        title: 'Erreur',
        text: 'Veuillez sélectionner un pôle',
        icon: 'error',
        confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });
      return;
    }

    setLoading(true);
    try {
      // Générer le numéro de facture (FA-AAAA-00001)
      const year = new Date().getFullYear();
      const { data: lastFacture } = await supabase
        .from('ventes')
        .select('numero')
        .like('numero', `FA-${year}-%`)
        .order('numero', { ascending: false })
        .limit(1)
        .single();

      let nextNumber = 1;
      if (lastFacture?.numero) {
        const lastNum = parseInt(lastFacture.numero.split('-')[2]);
        nextNumber = lastNum + 1;
      }
      const numero = `FA-${year}-${String(nextNumber).padStart(5, '0')}`;

      const { data: vente, error: venteError } = await supabase.from('ventes').insert({
        numero,
        client_id: selectedClient,
        pole: selectedPole as Pole,
        total,
        statut: 'brouillon',
      }).select().single();

      if (venteError) throw venteError;

      // Insérer les lignes - copier les données du produit au moment de la facturation
      for (const ligne of lignes) {
        let designation = ligne.designation_prestation || null;
        let reference = null;
        let prixUnitaire = ligne.prix_unitaire;

        // Pour les produits, copier la désignation, référence et prix du produit au moment de la facturation
        if (ligne.type === 'produit' && ligne.produit_id) {
          const produit = produits.find(p => p.id === ligne.produit_id);
          if (produit) {
            designation = produit.designation;
            // reference = produit.reference; // Ajouter si la table produits a une colonne reference
            prixUnitaire = produit.prix_fcfa || ligne.prix_unitaire;
          }
        }

        const { error: lignesError } = await supabase.from('lignes_vente').insert({
          vente_id: vente.id,
          produit_id: ligne.produit_id || null,
          designation,
          quantite: ligne.quantite,
          prix_unitaire: prixUnitaire,
          type_ligne: ligne.type,
        });
        if (lignesError) throw lignesError;

        // Mettre à jour le stock pour les produits
        if (ligne.type === 'produit' && ligne.produit_id) {
          const { data: currentStock } = await supabase.from('produits').select('stock_actuel').eq('id', ligne.produit_id).single();
          const newStock = (currentStock?.stock_actuel || 0) - ligne.quantite;
          const { error: stockError } = await supabase.from('produits').update({ stock_actuel: newStock }).eq('id', ligne.produit_id);
          if (stockError) throw stockError;
        }
      }

      await Swal.fire({
        title: 'Succès !',
        text: 'Facture enregistrée avec succès !',
        icon: 'success',
        confirmButtonColor: SWEETALERT_CONFIG.successButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });

      router.push('/gestion-commerciale/ventes/historique');
    } catch (err) {
      await Swal.fire({
        title: 'Erreur',
        text: errorMessage(err, 'Erreur lors de l\'enregistrement de la facture'),
        icon: 'error',
        confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <PageHeader
        title="Nouvelle Facture"
        description="Enregistrement d'une nouvelle facture"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-6"
        >
          <Link href="/gestion-commerciale/ventes/historique">
            <button className="flex items-center gap-2 text-slate-600 hover:text-[#1D4ED8] transition-colors">
              <ArrowLeft className="w-5 h-5" />
              Retour à l&apos;historique
            </button>
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl mx-auto"
        >
          <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-lg">
            <div className="space-y-6">
              {/* Entité émettrice */}
              {/* Entité émettrice - GROUP MI fixe */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Entité émettrice
                </label>
                <input
                  type="text"
                  value="GROUP MI"
                  disabled
                  className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl bg-slate-50 text-slate-600"
                />
              </div>

              {/* Type de document - FACTURE fixe */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Type de document
                </label>
                <input
                  type="text"
                  value="FACTURE"
                  disabled
                  className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl bg-slate-50 text-slate-600"
                />
              </div>

              {/* Client */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Client *
                </label>
                <ClientSelector
                  value={selectedClient}
                  onChange={setSelectedClient}
                  placeholder="Rechercher un client..."
                  allowCreate={true}
                  onCreateClient={async (nom) => {
                    const { data, error } = await supabase.from('clients').insert({
                      nom,
                      statut: 'client',
                      poles: [selectedPole as Pole],
                    }).select().single();
                    if (error) throw error;
                    setSelectedClient(data.id);
                  }}
                />
              </div>

              {/* Pôle */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Pôle *
                </label>
                <PoleSelector selectedPole={selectedPole} onPoleChange={setSelectedPole} label="Pôle" alwaysVisible showAllOption={false} />
              </div>

              {/* Date d'échéance */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Date d&apos;échéance
                </label>
                <input
                  type="date"
                  value={dateEcheance}
                  onChange={(e) => setDateEcheance(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"
                />
              </div>

              {/* Référence / Objet */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Référence / Objet
                </label>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Référence ou objet de la facture"
                  className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"
                />
              </div>

              {/* Notes client */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Notes client (visibles sur le PDF)
                </label>
                <textarea
                  value={notesClient}
                  onChange={(e) => setNotesClient(e.target.value)}
                  rows={2}
                  placeholder="Notes visibles par le client"
                  className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl resize-none"
                />
              </div>

              {/* Notes internes */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Notes internes (non visibles)
                </label>
                <textarea
                  value={notesInternes}
                  onChange={(e) => setNotesInternes(e.target.value)}
                  rows={2}
                  placeholder="Notes internes pour l'équipe"
                  className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl resize-none"
                />
              </div>

              {/* Lignes de facture */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Lignes de facture *
                </label>
                <div className="space-y-4">
                  {/* Ajouter une ligne */}
                  <div className="border-2 border-dashed border-slate-200 rounded-xl p-4">
                    <div className="flex gap-4 mb-4">
                      <button
                        type="button"
                        onClick={() => setNewLigneType('produit')}
                        className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                          newLigneType === 'produit' ? 'bg-[#1D4ED8] text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <Package className="w-4 h-4 inline mr-2" />
                        Produit
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewLigneType('prestation')}
                        className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                          newLigneType === 'prestation' ? 'bg-[#1D4ED8] text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <FileText className="w-4 h-4 inline mr-2" />
                        Prestation
                      </button>
                    </div>

                    {newLigneType === 'produit' ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <select
                          value={newLigneProduit}
                          onChange={(e) => setNewLigneProduit(e.target.value)}
                          className="px-4 py-2 border-2 border-slate-200 rounded-xl"
                        >
                          <option value="">Sélectionnez un produit</option>
                          {produits.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.designation} - {p.prix_fcfa?.toLocaleString('fr-FR')} FCFA
                              {p.stock_actuel !== undefined && ` (Stock: ${p.stock_actuel})`}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          value={newLigneQuantite}
                          onChange={(e) => setNewLigneQuantite(parseInt(e.target.value) || 1)}
                          min="1"
                          placeholder="Quantité"
                          className="px-4 py-2 border-2 border-slate-200 rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={addLigne}
                          className="bg-[#D4AF37] text-[#1D4ED8] px-4 py-2 rounded-xl font-medium hover:bg-[#B89B6E] transition-colors"
                        >
                          <Plus className="w-4 h-4 inline mr-2" />
                          Ajouter
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <input
                          type="text"
                          value={newLigneDesignation}
                          onChange={(e) => setNewLigneDesignation(e.target.value)}
                          placeholder="Désignation"
                          className="px-4 py-2 border-2 border-slate-200 rounded-xl"
                        />
                        <input
                          type="number"
                          value={newLignePrix}
                          onChange={(e) => setNewLignePrix(parseInt(e.target.value) || 0)}
                          placeholder="Prix unitaire (FCFA)"
                          className="px-4 py-2 border-2 border-slate-200 rounded-xl"
                        />
                        <input
                          type="number"
                          value={newLigneQuantite}
                          onChange={(e) => setNewLigneQuantite(parseInt(e.target.value) || 1)}
                          min="1"
                          placeholder="Quantité"
                          className="px-4 py-2 border-2 border-slate-200 rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={addLigne}
                          className="bg-[#D4AF37] text-[#1D4ED8] px-4 py-2 rounded-xl font-medium hover:bg-[#B89B6E] transition-colors"
                        >
                          <Plus className="w-4 h-4 inline mr-2" />
                          Ajouter
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Liste des lignes */}
                  {lignes.length > 0 && (
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full">
                        <thead className="bg-slate-50">
                          <tr>
                            <th className="px-4 py-2 text-left text-xs font-semibold text-slate-600 uppercase">Type</th>
                            <th className="px-4 py-2 text-left text-xs font-semibold text-slate-600 uppercase">Désignation</th>
                            <th className="px-4 py-2 text-right text-xs font-semibold text-slate-600 uppercase">Prix unitaire</th>
                            <th className="px-4 py-2 text-right text-xs font-semibold text-slate-600 uppercase">Quantité</th>
                            <th className="px-4 py-2 text-right text-xs font-semibold text-slate-600 uppercase">Total</th>
                            <th className="px-4 py-2 text-center text-xs font-semibold text-slate-600 uppercase">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {lignes.map((ligne) => (
                            <tr key={ligne.id} className="border-t border-slate-100">
                              <td className="px-4 py-3 text-sm">
                                {ligne.type === 'produit' ? (
                                  <span className="inline-flex items-center gap-1">
                                    <Package className="w-4 h-4 text-[#1D4ED8]" />
                                    Produit
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1">
                                    <FileText className="w-4 h-4 text-[#D4AF37]" />
                                    Prestation
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-sm text-slate-900">
                                {ligne.type === 'produit'
                                  ? produits.find(p => p.id === ligne.produit_id)?.designation
                                  : ligne.designation_prestation}
                              </td>
                              <td className="px-4 py-3 text-sm text-right text-slate-900">
                                {ligne.prix_unitaire.toLocaleString('fr-FR')} FCFA
                              </td>
                              <td className="px-4 py-3 text-sm text-right text-slate-900">
                                {ligne.quantite}
                              </td>
                              <td className="px-4 py-3 text-sm text-right font-medium text-slate-900">
                                {(ligne.prix_unitaire * ligne.quantite).toLocaleString('fr-FR')} FCFA
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => removeLigne(ligne.id)}
                                  className="text-red-600 hover:text-red-700"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-slate-50">
                          <tr>
                            <td colSpan={4} className="px-4 py-3 text-right font-semibold text-slate-700">
                              Total
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-lg text-[#1D4ED8]">
                              {total.toLocaleString('fr-FR')} FCFA
                            </td>
                            <td></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Bouton enregistrer */}
              <div className="flex justify-end gap-4">
                <Link href="/gestion-commerciale/ventes/historique">
                  <Button variant="outline">
                    Annuler
                  </Button>
                </Link>
                <Button
                  onClick={handleSave}
                  disabled={loading}
                  className="bg-gradient-to-r from-[#D4AF37] to-[#B89B6E] text-white"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {loading ? 'Enregistrement...' : 'Enregistrer la facture'}
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
