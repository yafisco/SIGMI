'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, Save, Plus, Trash2, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import Swal from 'sweetalert2';
import { SWEETALERT_CONFIG } from '@/lib/constants';
import { entiteService } from '@/lib/services/entiteService';
import type { EntiteEmettrice } from '@/types';

interface LigneBL {
  id: string;
  produit_id?: string;
  designation: string;
  description?: string;
  qte_commandee: number;
  qte_livree: number;
  numeros_serie: string[];
}

interface Client {
  id: string;
  nom: string;
  adresse?: string;
  contact?: string;
}

interface Facture {
  id: string;
  numero: string;
  client_id: string;
}

interface Devis {
  id: string;
  numero: string;
  client_id: string;
}

export default function EditBLPage() {
  const params = useParams();
  const router = useRouter();
  const [clients, setClients] = useState<Client[]>([]);
  const [factures, setFactures] = useState<Facture[]>([]);
  const [devis, setDevis] = useState<Devis[]>([]);
  const [entites, setEntites] = useState<EntiteEmettrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    numero: '',
    entite_emettrice_id: '',
    statut: 'brouillon' as 'brouillon' | 'valide' | 'en_cours_livraison' | 'livre' | 'livre_partiellement' | 'annule',
    date_livraison: '',
    client_id: '',
    adresse_livraison: '',
    contact_livraison: '',
    facture_id: '',
    devis_id: '',
    ref_bon_commande_client: '',
    livreur: '',
    mode_livraison: 'sur site' as 'sur site' | 'retrait_magasin' | 'transporteur',
    observations: '',
    notes_internes: '',
  });

  const [lignes, setLignes] = useState<LigneBL[]>([]);

  useEffect(() => {
    async function fetchData() {
      const [blData, lignesData, clientsData, facturesData, devisData, entitesData] = await Promise.all([
        supabase.from('bons_livraison').select('*').eq('id', params.id).single(),
        supabase
          .from('lignes_bl')
          .select('*, numeros_serie_bl(numero_serie)')
          .eq('bl_id', params.id)
          .order('ordre'),
        supabase.from('clients').select('id, nom, adresse, contact'),
        supabase.from('ventes').select('id, numero, client_id').not('type_document', 'eq', 'proforma'),
        supabase.from('devis').select('id, numero, client_id').eq('statut', 'accepté'),
        entiteService.getAll(),
      ]);

      if (blData.data) {
        const bl = blData.data;
        setFormData({
          numero: bl.numero || '',
          entite_emettrice_id: bl.entite_emettrice_id || '',
          statut: bl.statut,
          date_livraison: bl.date_livraison ? bl.date_livraison.split('T')[0] : '',
          client_id: bl.client_id || '',
          adresse_livraison: bl.adresse_livraison || '',
          contact_livraison: bl.contact_livraison || '',
          facture_id: bl.facture_id || '',
          devis_id: bl.devis_id || '',
          ref_bon_commande_client: bl.ref_bon_commande_client || '',
          livreur: bl.livreur || '',
          mode_livraison: bl.mode_livraison || 'sur site',
          observations: bl.observations || '',
          notes_internes: bl.notes_internes || '',
        });
      }

      setLignes((lignesData.data || []).map(l => ({
        id: l.id,
        produit_id: l.produit_id,
        designation: l.designation,
        description: l.description,
        qte_commandee: l.qte_commandee,
        qte_livree: l.qte_livree,
        numeros_serie: (l.numeros_serie_bl || []).map((ns: { numero_serie: string }) => ns.numero_serie),
      })));

      setClients(clientsData.data || []);
      setFactures(facturesData.data || []);
      setDevis(devisData.data || []);
      setEntites(entitesData);
      setLoading(false);
    }
    fetchData();
  }, [params.id]);

  const handleClientChange = (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    if (client) {
      setFormData(prev => ({
        ...prev,
        client_id: clientId,
        adresse_livraison: client.adresse || prev.adresse_livraison,
        contact_livraison: client.contact || prev.contact_livraison,
      }));
    }
  };

  const addLigne = () => {
    setLignes([...lignes, {
      id: crypto.randomUUID(),
      designation: '',
      qte_commandee: 0,
      qte_livree: 0,
      numeros_serie: [],
    }]);
  };

  const removeLigne = (id: string) => {
    setLignes(lignes.filter(l => l.id !== id));
  };

  const updateLigne = (id: string, field: keyof LigneBL, value: LigneBL[keyof LigneBL]) => {
    setLignes(lignes.map(l => l.id === id ? { ...l, [field]: value } : l));
  };

  const handleSave = async () => {
    setFieldErrors({});
    if (!formData.entite_emettrice_id) {
      setFieldErrors({ entite_emettrice_id: 'L\'entité émettrice est obligatoire' });
      await Swal.fire({
        title: 'Erreur',
        text: 'Veuillez sélectionner une entité émettrice',
        icon: 'error',
        confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });
      return;
    }

    if (!formData.client_id) {
      await Swal.fire({
        title: 'Erreur',
        text: 'Veuillez sélectionner un client',
        icon: 'error',
        confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });
      return;
    }

    if (lignes.length === 0) {
      await Swal.fire({
        title: 'Erreur',
        text: 'Veuillez ajouter au moins une ligne',
        icon: 'error',
        confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });
      return;
    }

    setSaving(true);
    try {
      const { error: blError } = await supabase
        .from('bons_livraison')
        .update({
          entite_emettrice_id: formData.entite_emettrice_id,
          statut: formData.statut,
          date_livraison: formData.date_livraison,
          client_id: formData.client_id,
          adresse_livraison: formData.adresse_livraison,
          contact_livraison: formData.contact_livraison,
          facture_id: formData.facture_id || null,
          devis_id: formData.devis_id || null,
          ref_bon_commande_client: formData.ref_bon_commande_client,
          livreur: formData.livreur,
          mode_livraison: formData.mode_livraison,
          observations: formData.observations,
          notes_internes: formData.notes_internes,
        })
        .eq('id', params.id);

      if (blError) throw blError;

      // Remplacer les lignes (les numéros de série sont supprimés en cascade)
      const { error: deleteError } = await supabase
        .from('lignes_bl')
        .delete()
        .eq('bl_id', params.id);

      if (deleteError) throw deleteError;

      for (const [index, ligne] of lignes.entries()) {
        const { data: ligneData, error: ligneError } = await supabase
          .from('lignes_bl')
          .insert({
            bl_id: params.id,
            produit_id: ligne.produit_id || null,
            designation: ligne.designation,
            description: ligne.description,
            qte_commandee: ligne.qte_commandee,
            qte_livree: ligne.qte_livree,
            ordre: index,
          })
          .select()
          .single();

        if (ligneError) throw ligneError;

        if (ligneData && ligne.numeros_serie.length > 0) {
          const { error: nsError } = await supabase.from('numeros_serie_bl').insert(
            ligne.numeros_serie.map(numero => ({
              ligne_bl_id: ligneData.id,
              numero_serie: numero,
            }))
          );
          if (nsError) throw nsError;
        }
      }

      await Swal.fire({
        title: 'Modifié !',
        text: 'Le BL a été modifié avec succès',
        icon: 'success',
        confirmButtonColor: SWEETALERT_CONFIG.successButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });

      router.push(`/gestion-commerciale/bl/${params.id}`);
    } catch {
      await Swal.fire({
        title: 'Erreur',
        text: 'Erreur lors de la modification du BL',
        icon: 'error',
        confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 flex items-center justify-center">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-6"
        >
          <Link href={`/gestion-commerciale/bl/${params.id}`}>
            <button className="flex items-center gap-2 text-slate-600 hover:text-[#1D4ED8] transition-colors">
              <ArrowLeft className="w-5 h-5" />
              Retour au BL
            </button>
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden"
        >
          <div className="p-6 border-b border-slate-200">
            <h1 className="text-2xl font-bold text-slate-900">Modifier le BL {formData.numero}</h1>
          </div>

          <div className="p-6 space-y-6">
            {/* Informations générales */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#1D4ED8]" />
                  Entité émettrice *
                </label>
                <select
                  value={formData.entite_emettrice_id}
                  onChange={(e) => setFormData({ ...formData, entite_emettrice_id: e.target.value })}
                  className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-[#1D4ED8]/20 ${
                    fieldErrors.entite_emettrice_id ? 'border-red-500 focus:border-red-500' : 'border-slate-300 focus:border-[#1D4ED8]'
                  }`}
                >
                  <option value="">Sélectionner une entité</option>
                  {entites.map((entite) => (
                    <option key={entite.id} value={entite.id}>
                      {entite.nom}
                    </option>
                  ))}
                </select>
                {fieldErrors.entite_emettrice_id && (
                  <p className="text-red-600 text-sm mt-1">{fieldErrors.entite_emettrice_id}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Statut</label>
                <select
                  value={formData.statut}
                  onChange={(e) => setFormData({ ...formData, statut: e.target.value as typeof formData.statut })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                >
                  <option value="brouillon">Brouillon</option>
                  <option value="valide">Validé</option>
                  <option value="en_cours_livraison">En cours de livraison</option>
                  <option value="livre">Livré</option>
                  <option value="livre_partiellement">Livré partiellement</option>
                  <option value="annule">Annulé</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Client *</label>
                <select
                  value={formData.client_id}
                  onChange={(e) => handleClientChange(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                >
                  <option value="">Sélectionner un client</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.nom}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Date de livraison *</label>
                <input
                  type="date"
                  value={formData.date_livraison}
                  onChange={(e) => setFormData({ ...formData, date_livraison: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Adresse de livraison</label>
                <input
                  type="text"
                  value={formData.adresse_livraison}
                  onChange={(e) => setFormData({ ...formData, adresse_livraison: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Contact de livraison</label>
                <input
                  type="text"
                  value={formData.contact_livraison}
                  onChange={(e) => setFormData({ ...formData, contact_livraison: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Référence facture (optionnel)</label>
                <select
                  value={formData.facture_id}
                  onChange={(e) => setFormData({ ...formData, facture_id: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                >
                  <option value="">Sélectionner une facture</option>
                  {factures.map(f => (
                    <option key={f.id} value={f.id}>{f.numero}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Référence devis (optionnel)</label>
                <select
                  value={formData.devis_id}
                  onChange={(e) => setFormData({ ...formData, devis_id: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                >
                  <option value="">Sélectionner un devis</option>
                  {devis.map(d => (
                    <option key={d.id} value={d.id}>{d.numero}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Référence bon de commande client</label>
                <input
                  type="text"
                  value={formData.ref_bon_commande_client}
                  onChange={(e) => setFormData({ ...formData, ref_bon_commande_client: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Livreur</label>
                <input
                  type="text"
                  value={formData.livreur}
                  onChange={(e) => setFormData({ ...formData, livreur: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Mode de livraison *</label>
                <select
                  value={formData.mode_livraison}
                  onChange={(e) => setFormData({ ...formData, mode_livraison: e.target.value as typeof formData.mode_livraison })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                >
                  <option value="sur site">Sur site</option>
                  <option value="retrait_magasin">Retrait au magasin</option>
                  <option value="transporteur">Transporteur</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Observations</label>
                <textarea
                  value={formData.observations}
                  onChange={(e) => setFormData({ ...formData, observations: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Notes internes</label>
                <textarea
                  value={formData.notes_internes}
                  onChange={(e) => setFormData({ ...formData, notes_internes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>
            </div>

            {/* Lignes */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900">Lignes de livraison</h3>
                <Button onClick={addLigne} variant="outline">
                  <Plus className="w-4 h-4 mr-2" />
                  Ajouter une ligne
                </Button>
              </div>

              <div className="space-y-4">
                {lignes.map((ligne, index) => (
                  <div key={ligne.id} className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                    <div className="flex justify-between items-start mb-4">
                      <span className="text-sm font-medium text-slate-600">Ligne {index + 1}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeLigne(ligne.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Désignation *</label>
                        <input
                          type="text"
                          value={ligne.designation}
                          onChange={(e) => updateLigne(ligne.id, 'designation', e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Description</label>
                        <input
                          type="text"
                          value={ligne.description || ''}
                          onChange={(e) => updateLigne(ligne.id, 'description', e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Qté commandée *</label>
                        <input
                          type="number"
                          value={ligne.qte_commandee}
                          onChange={(e) => updateLigne(ligne.id, 'qte_commandee', parseInt(e.target.value) || 0)}
                          className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Qté livrée *</label>
                        <input
                          type="number"
                          value={ligne.qte_livree}
                          onChange={(e) => updateLigne(ligne.id, 'qte_livree', parseInt(e.target.value) || 0)}
                          className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-slate-700 mb-2">Numéros de série (un par ligne)</label>
                        <textarea
                          value={ligne.numeros_serie.join('\n')}
                          onChange={(e) => updateLigne(ligne.id, 'numeros_serie', e.target.value.split('\n').filter(n => n.trim()))}
                          rows={3}
                          placeholder="SER001\nSER002\nSER003"
                          className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4 pt-6 border-t border-slate-200">
              <Link href={`/gestion-commerciale/bl/${params.id}`} className="flex-1">
                <Button variant="outline" className="w-full" disabled={saving}>
                  Annuler
                </Button>
              </Link>
              <Button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white"
              >
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
