'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Package, DollarSign, Tag, Save, Upload, X, Image as ImageIcon } from 'lucide-react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/utils/errorHandler';
import { storageService } from '@/lib/services';

function CreateProduitPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get('from') || '';
  const [formData, setFormData] = useState({
    reference: '',
    designation: '',
    description: '',
    prix_unitaire: '',
    unite_mesure: 'unité',
    fournisseur_id: '',
    pole: '',
    stock_minimum: '0',
    stock_initial: '0',
    image_url: '',
  });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [fournisseurs, setFournisseurs] = useState<{ id: string; raison_sociale: string }[]>([]);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Générer référence automatique
  const generateReference = async () => {
    const { data, error } = await supabase
      .from('produits')
      .select('reference')
      .order('created_at', { ascending: false })
      .limit(1);
    
    if (error || !data || data.length === 0) {
      return 'PROD-001';
    }
    
    const lastRef = data[0].reference;
    const match = lastRef.match(/PROD-(\d+)/);
    if (match) {
      const num = parseInt(match[1]) + 1;
      return `PROD-${num.toString().padStart(3, '0')}`;
    }
    return 'PROD-001';
  };

  const getBackLink = () => {
    if (from === 'gestion-commerciale') return '/gestion-commerciale';
    return '/gestion-commerciale/produits';
  };

  useEffect(() => {
    async function fetchFournisseurs() {
      const { data } = await supabase
        .from('fournisseurs')
        .select('id, raison_sociale')
        .eq('actif', true)
        .order('raison_sociale');
      setFournisseurs(data || []);
    }
    fetchFournisseurs();
    
    // Générer référence automatique au chargement
    generateReference().then(ref => {
      setFormData(prev => ({ ...prev, reference: ref }));
    });
  }, [from]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const uploadResult = await storageService.uploadFile(file, 'produits/');
      setFormData({ ...formData, image_url: uploadResult.url });
      setImagePreview(uploadResult.url);
    } catch (error: any) {
      console.error('Erreur upload:', error);
      setError(`Erreur lors de l'upload: ${error?.message || 'Erreur inconnue'}`);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = () => {
    setFormData({ ...formData, image_url: '' });
    setImagePreview(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const stockInitial = parseInt(formData.stock_initial) || 0;
      const { data: produit, error } = await supabase.from('produits').insert({
        reference: formData.reference,
        designation: formData.designation,
        description: formData.description,
        prix_unitaire: parseFloat(formData.prix_unitaire),
        unite_mesure: formData.unite_mesure,
        fournisseur_id: formData.fournisseur_id || null,
        pole: formData.pole || null,
        stock_minimum: parseInt(formData.stock_minimum),
        image_url: formData.image_url || null,
        actif: true,
      }).select().single();

      if (error) throw error;

      // Mouvement d'entrée automatique si stock initial > 0
      if (stockInitial > 0) {
        await supabase.from('mouvements_stock').insert({
          produit_id: produit.id,
          type_mouvement: 'entrée',
          quantite: stockInitial,
          source: 'ajustement',
          notes: 'Stock initial',
        });
      }

      if (error) throw error;
      router.push(getBackLink());
    } catch (err) {
      setError(errorMessage(err, 'Erreur lors de la création du produit'));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-amber-50">
      <div className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <Link href={getBackLink()}>
              <Button variant="ghost" size="icon" className="hover:bg-blue-100 hover:text-blue-600">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex-1">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-[#1D4ED8] to-[#D4AF37] bg-clip-text text-transparent">
                Nouveau produit
              </h1>
              <p className="text-slate-600 text-sm mt-0.5">Ajoutez un nouveau produit au catalogue</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-3xl mx-auto">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-lg shadow-blue-100/50">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#2563EB] flex items-center justify-center shadow-lg">
                  <Package className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Informations du produit</h2>
                  <p className="text-slate-500 text-sm">Détails du produit</p>
                </div>
              </div>
              
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[#1D4ED8]" />
                    Référence *
                  </label>
                  <input
                    type="text"
                    value={formData.reference}
                    onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] transition-all hover:border-slate-300 text-slate-900 bg-white"
                    placeholder="PROD-001"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#1D4ED8]" />
                    Désignation *
                  </label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] transition-all hover:border-slate-300 text-slate-900 bg-white"
                    placeholder="Nom du produit"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#1D4ED8]" />
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] transition-all hover:border-slate-300 text-slate-900 placeholder:text-slate-400 bg-white"
                    rows={3}
                    placeholder="Description du produit"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#1D4ED8]" />
                    Image du produit
                  </label>
                  <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 hover:border-[#1D4ED8] transition-colors">
                    {imagePreview ? (
                      <div className="relative">
                        <img 
                          src={imagePreview} 
                          alt="Aperçu" 
                          className="w-full h-48 object-cover rounded-lg"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute top-2 right-2"
                          onClick={handleRemoveImage}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="text-center">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          disabled={uploading}
                          className="hidden"
                          id="image-upload"
                        />
                        <label
                          htmlFor="image-upload"
                          className="cursor-pointer"
                        >
                          <div className="flex flex-col items-center">
                            <Upload className="w-12 h-12 text-slate-400 mb-2" />
                            <p className="text-sm text-slate-600">
                              {uploading ? 'Upload en cours...' : 'Cliquez pour uploader une image'}
                            </p>
                            <p className="text-xs text-slate-400 mt-1">PNG, JPG jusqu'à 5MB</p>
                          </div>
                        </label>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-[#1D4ED8]" />
                      Prix FCFA *
                    </label>
                    <input
                      type="number"
                      value={formData.prix_unitaire}
                      onChange={(e) => setFormData({ ...formData, prix_unitaire: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] transition-all hover:border-slate-300 text-slate-900 bg-white"
                      placeholder="50000"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                      <Package className="w-4 h-4 text-[#1D4ED8]" />
                      Unité de mesure
                    </label>
                    <input
                      type="text"
                      value={formData.unite_mesure}
                      onChange={(e) => setFormData({ ...formData, unite_mesure: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] transition-all hover:border-slate-300 text-slate-900 bg-white"
                      placeholder="unité"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                      <Package className="w-4 h-4 text-[#1D4ED8]" />
                      Quantité initiale
                    </label>
                    <input
                      type="number"
                      value={formData.stock_initial}
                      onChange={(e) => setFormData({ ...formData, stock_initial: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] transition-all hover:border-slate-300 text-slate-900 bg-white"
                      placeholder="0"
                      min="0"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                      <Package className="w-4 h-4 text-[#1D4ED8]" />
                      Fournisseur
                    </label>
                    <select
                      value={formData.fournisseur_id}
                      onChange={(e) => setFormData({ ...formData, fournisseur_id: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] transition-all hover:border-slate-300 text-slate-900 bg-white"
                    >
                      <option value="">Sélectionnez un fournisseur</option>
                      {fournisseurs.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.raison_sociale}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                      <Tag className="w-4 h-4 text-[#1D4ED8]" />
                      Pôle
                    </label>
                    <select
                      value={formData.pole}
                      onChange={(e) => setFormData({ ...formData, pole: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] transition-all hover:border-slate-300 text-slate-900 bg-white"
                    >
                      <option value="">Sélectionnez un pôle</option>
                      <option value="ingénierie informatique">Ingénierie informatique</option>
                      <option value="génie civil et BTP">Génie civil et BTP</option>
                      <option value="agrobusiness">Agrobusiness</option>
                      <option value="trading international">Trading international</option>
                      <option value="transition énergétique">Transition énergétique</option>
                      <option value="centre d'incubation">Centre d'incubation</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#1D4ED8]" />
                    Stock minimum
                  </label>
                  <input
                    type="number"
                    value={formData.stock_minimum}
                    onChange={(e) => setFormData({ ...formData, stock_minimum: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] transition-all hover:border-slate-300 text-slate-900 bg-white"
                    placeholder="10"
                  />
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl">
                  {error}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-4 pt-4">
              <Link href="/gestion-commerciale/produits">
                <Button variant="outline" className="px-6 py-3 rounded-xl hover:bg-slate-100" disabled={loading}>
                  Annuler
                </Button>
              </Link>
              <Button type="submit" disabled={loading} className="bg-gradient-to-r from-[#D4AF37] to-[#B89B6E] hover:from-[#B89B6E] hover:to-[#D4AF37] text-[#1D4ED8] shadow-lg border-2 border-[#D4AF37] px-6 py-3 rounded-xl transition-all hover:scale-105">
                <Save className="w-4 h-4 mr-2" />
                {loading ? 'Création...' : 'Créer le produit'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function CreateProduitPage() {
  return (
    <Suspense>
      <CreateProduitPageContent />
    </Suspense>
  );
}
