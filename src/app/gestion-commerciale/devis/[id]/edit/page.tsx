'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, FileText, Plus, Minus, Save, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/utils/errorHandler';
import { entiteService } from '@/lib/services/entiteService';
import type { EntiteEmettrice } from '@/types';

interface LigneDevis {
  id?: string;
  produit_id?: string;
  designation: string;
  quantite: number;
  prix_unitaire: number;
}

export default function EditDevisPage() {
  const params = useParams();
  const router = useRouter();
  const [formData, setFormData] = useState({
    numero: '',
    client_id: '',
    entite_emettrice_id: '',
    date: '',
    date_validite: '',
    notes: '',
    statut: 'brouillon',
  });
  const [lignes, setLignes] = useState<LigneDevis[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [clients, setClients] = useState<{ id: string; nom: string }[]>([]);
  const [produits, setProduits] = useState<{ id: string; designation: string; prix_unitaire: number }[]>([]);
  const [entites, setEntites] = useState<EntiteEmettrice[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      const [devisData, lignesData, clientsData, produitsData, entitesData] = await Promise.all([
        supabase.from('devis').select('*').eq('id', params.id).single(),
        supabase.from('lignes_devis').select('*').eq('devis_id', params.id),
        supabase.from('clients').select('id, nom').eq('statut', 'client').order('nom'),
        supabase.from('produits').select('id, designation, prix_unitaire').eq('actif', true).order('designation'),
        entiteService.getAll(),
      ]);

      if (devisData.data) {
        setFormData({
          numero: devisData.data.numero,
          client_id: devisData.data.client_id,
          entite_emettrice_id: devisData.data.entite_emettrice_id || '',
          date: devisData.data.date.split('T')[0],
          date_validite: devisData.data.date_validite ? devisData.data.date_validite.split('T')[0] : '',
          notes: devisData.data.notes || '',
          statut: devisData.data.statut,
        });
      }

      setLignes(lignesData.data || []);
      setClients(clientsData.data || []);
      setProduits(produitsData.data || []);
      setEntites(entitesData);
      setInitialLoading(false);
    }
    fetchData();
  }, [params.id]);

  const addLigne = () => {
    setLignes([...lignes, { designation: '', quantite: 1, prix_unitaire: 0 }]);
  };

  const removeLigne = (index: number) => {
    setLignes(lignes.filter((_, i) => i !== index));
  };

  const updateLigne = (index: number, field: keyof LigneDevis, value: LigneDevis[keyof LigneDevis]) => {
    const newLignes = [...lignes];
    newLignes[index] = { ...newLignes[index], [field]: value };
    setLignes(newLignes);
  };

  const totalHT = lignes.reduce((sum, ligne) => sum + (ligne.quantite * ligne.prix_unitaire), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!formData.client_id || lignes.length === 0) {
      setError('Veuillez sélectionner un client et ajouter au moins une ligne');
      setLoading(false);
      return;
    }

    try {
      const { error: devisError } = await supabase
        .from('devis')
        .update({
          numero: formData.numero,
          client_id: formData.client_id,
          entite_emettrice_id: formData.entite_emettrice_id || null,
          date: formData.date,
          date_validite: formData.date_validite || null,
          total_ht: totalHT,
          total_ttc: totalHT * 1.18,
          notes: formData.notes,
          statut: formData.statut,
        })
        .eq('id', params.id);

      if (devisError) throw devisError;

      const { error: deleteError } = await supabase
        .from('lignes_devis')
        .delete()
        .eq('devis_id', params.id);

      if (deleteError) throw deleteError;

      const lignesToInsert = lignes.map(ligne => ({
        devis_id: params.id,
        produit_id: ligne.produit_id || null,
        designation: ligne.designation,
        quantite: ligne.quantite,
        prix_unitaire: ligne.prix_unitaire,
      }));

      const { error: lignesError } = await supabase.from('lignes_devis').insert(lignesToInsert);
      if (lignesError) throw lignesError;

      router.push(`/gestion-commerciale/devis/${params.id}`);
    } catch (err) {
      setError(errorMessage(err, 'Erreur lors de la modification du devis'));
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-amber-50 flex items-center justify-center">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-amber-50">
      <div className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <Link href={`/gestion-commerciale/devis/${params.id}`}>
              <Button variant="ghost" size="icon" className="hover:bg-cyan-100 hover:text-cyan-600">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex-1">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-[#0891B2] to-[#06B6D4] bg-clip-text text-transparent">
                Modifier le devis
              </h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-4xl mx-auto">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-lg">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0891B2] to-[#06B6D4] flex items-center justify-center shadow-lg">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Informations du devis</h2>
                </div>
              </div>
              
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Numéro</label>
                    <input
                      type="text"
                      value={formData.numero}
                      onChange={(e) => setFormData({ ...formData, numero: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Client *</label>
                    <select
                      value={formData.client_id}
                      onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"
                      required
                    >
                      <option value="">Sélectionnez un client</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>{c.nom}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Date *</label>
                    <input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Date de validité</label>
                    <input
                      type="date"
                      value={formData.date_validite}
                      onChange={(e) => setFormData({ ...formData, date_validite: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Entité émettrice</label>
                    <select
                      value={formData.entite_emettrice_id}
                      onChange={(e) => setFormData({ ...formData, entite_emettrice_id: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"
                    >
                      <option value="">Sélectionnez une entité</option>
                      {entites.map((e) => (
                        <option key={e.id} value={e.id}>{e.nom}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Statut</label>
                    <select
                      value={formData.statut}
                      onChange={(e) => setFormData({ ...formData, statut: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"
                    >
                      <option value="brouillon">Brouillon</option>
                      <option value="envoyé">Envoyé</option>
                      <option value="accepté">Accepté</option>
                      <option value="refusé">Refusé</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-lg">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-slate-900">Lignes du devis</h3>
                <Button type="button" onClick={addLigne} variant="outline" size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Ajouter une ligne
                </Button>
              </div>

              {lignes.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <FileText className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                  <p>Aucune ligne ajoutée</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {lignes.map((ligne, index) => (
                    <div key={index} className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Produit / Désignation</label>
                          <select
                            value={ligne.produit_id || ''}
                            onChange={(e) => {
                              const produit = produits.find(p => p.id === e.target.value);
                              updateLigne(index, 'produit_id', e.target.value);
                              if (produit) {
                                updateLigne(index, 'designation', produit.designation);
                                updateLigne(index, 'prix_unitaire', produit.prix_unitaire);
                              }
                            }}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                          >
                            <option value="">Personnalisé</option>
                            {produits.map((p) => (
                              <option key={p.id} value={p.id}>{p.designation}</option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={ligne.designation}
                            onChange={(e) => updateLigne(index, 'designation', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm mt-2"
                            placeholder="Désignation"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Quantité</label>
                          <input
                            type="number"
                            value={ligne.quantite}
                            onChange={(e) => updateLigne(index, 'quantite', parseInt(e.target.value) || 0)}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Prix unitaire</label>
                          <input
                            type="number"
                            value={ligne.prix_unitaire}
                            onChange={(e) => updateLigne(index, 'prix_unitaire', parseFloat(e.target.value) || 0)}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                          />
                        </div>
                        <div className="flex items-end">
                          <div className="flex-1 text-right">
                            <p className="text-sm font-bold text-slate-900">{(ligne.quantite * ligne.prix_unitaire).toLocaleString('fr-FR')} FCFA</p>
                          </div>
                          <Button type="button" variant="ghost" size="sm" className="text-red-600 ml-2" onClick={() => removeLigne(index)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-6 pt-6 border-t border-slate-200">
                <div className="flex justify-between text-xl font-bold text-slate-900">
                  <span>Total HT</span>
                  <span>{totalHT.toLocaleString('fr-FR')} FCFA</span>
                </div>
                <div className="flex justify-between text-slate-600 mt-2">
                  <span>TTC (18%)</span>
                  <span>{(totalHT * 1.18).toLocaleString('fr-FR')} FCFA</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-lg">
              <label className="block text-sm font-semibold text-slate-700 mb-2">Notes</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"
                rows={3}
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-4 pt-4">
              <Link href={`/gestion-commerciale/devis/${params.id}`}>
                <Button variant="outline" disabled={loading}>Annuler</Button>
              </Link>
              <Button type="submit" disabled={loading} className="bg-gradient-to-r from-[#0891B2] to-[#06B6D4] text-white">
                <Save className="w-4 h-4 mr-2" />
                {loading ? 'Modification...' : 'Enregistrer'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
