'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, TrendingUp, Save } from 'lucide-react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/utils/errorHandler';

function CreateMouvementPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get('from') || '';
  const [formData, setFormData] = useState({
    produit_id: '',
    type_mouvement: 'entrée',
    quantite: '',
    motif: '',
    reference: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [produits, setProduits] = useState<{ id: string; designation: string }[]>([]);

  const getBackLink = () => {
    if (from === 'gestion-commerciale') return '/gestion-commerciale';
    return '/gestion-commerciale/stocks';
  };

  useEffect(() => {
    async function fetchProduits() {
      const { data } = await supabase.from('produits').select('id, designation').eq('actif', true).order('designation');
      setProduits(data || []);
    }
    fetchProduits();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const quantiteValue = parseInt(formData.quantite);
      let quantite = quantiteValue;

      // Pour les sorties, stocker une valeur négative
      if (formData.type_mouvement === 'sortie') {
        quantite = -Math.abs(quantiteValue);
      }

      const { error } = await supabase.from('mouvements_stock').insert({
        produit_id: formData.produit_id,
        type_mouvement: formData.type_mouvement,
        quantite,
        motif: formData.motif,
        reference: formData.reference,
      });

      if (error) throw error;

      // Mettre à jour le stock actuel du produit
      const { data: currentStock } = await supabase.from('produits').select('stock_actuel').eq('id', formData.produit_id).single();
      const newStock = (currentStock?.stock_actuel || 0) + quantite;
      await supabase.from('produits').update({ stock_actuel: newStock }).eq('id', formData.produit_id);

      router.push(getBackLink());
    } catch (err) {
      setError(errorMessage(err, 'Erreur lors de la création du mouvement'));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-amber-50">
      <div className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <Link href={getBackLink()}>
              <Button variant="ghost" size="icon" className="hover:bg-purple-100 hover:text-purple-600">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex-1">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] bg-clip-text text-transparent">
                Nouveau mouvement de stock
              </h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-3xl mx-auto">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-lg">
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Produit *</label>
                  <select
                    value={formData.produit_id}
                    onChange={(e) => setFormData({ ...formData, produit_id: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"
                    required
                  >
                    <option value="">Sélectionnez un produit</option>
                    {produits.map((p) => (
                      <option key={p.id} value={p.id}>{p.designation}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Type de mouvement *</label>
                    <select
                      value={formData.type_mouvement}
                      onChange={(e) => setFormData({ ...formData, type_mouvement: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"
                      required
                    >
                      <option value="entrée">Entrée</option>
                      <option value="sortie">Sortie</option>
                      <option value="ajustement">Ajustement</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Quantité *</label>
                    <input
                      type="number"
                      value={formData.quantite}
                      onChange={(e) => setFormData({ ...formData, quantite: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"
                      min="1"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Motif</label>
                  <input
                    type="text"
                    value={formData.motif}
                    onChange={(e) => setFormData({ ...formData, motif: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"
                    placeholder="Ex: Réception, Vente, Casse, Correction..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Référence document</label>
                  <input
                    type="text"
                    value={formData.reference}
                    onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl"
                    placeholder="Ex: N° BL, N° Facture..."
                  />
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl mt-4">
                  {error}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-4 pt-4">
              <Link href="/gestion-commerciale/stocks">
                <Button variant="outline" disabled={loading}>Annuler</Button>
              </Link>
              <Button type="submit" disabled={loading} className="bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] text-white">
                <Save className="w-4 h-4 mr-2" />
                {loading ? 'Création...' : 'Créer'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function CreateMouvementPage() {
  return (
    <Suspense>
      <CreateMouvementPageContent />
    </Suspense>
  );
}
