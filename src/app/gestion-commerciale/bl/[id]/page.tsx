'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, Edit, Eye, Download, Printer, Upload, RefreshCw, Trash2, CheckCircle, XCircle, Clock, FileText, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { generateBLPDF } from '@/lib/pdf/blPdfGenerator';
import { blService } from '@/lib/services/blService';
import Swal from 'sweetalert2';
import { SWEETALERT_CONFIG } from '@/lib/constants';

interface LigneBL {
  id: string;
  produit_id?: string;
  designation: string;
  description?: string;
  qte_commandee: number;
  qte_livree: number;
  ordre: number;
  numeros_serie?: NumeroSerie[];
}

interface NumeroSerie {
  id: string;
  numero_serie: string;
}

interface BL {
  id: string;
  numero: string;
  entite_emettrice_id?: string;
  statut: 'brouillon' | 'valide' | 'en_cours_livraison' | 'livre' | 'livre_partiellement' | 'annule';
  date_livraison: string;
  client_id: string;
  client_nom?: string;
  adresse_livraison?: string;
  contact_livraison?: string;
  clients?: { nom: string };
}
  facture_id?: string;
  facture_numero?: string;
  devis_id?: string;
  devis_numero?: string;
  ref_bon_commande_client?: string;
  livreur?: string;
  mode_livraison: 'sur site' | 'retrait_magasin' | 'transporteur';
  observations?: string;
  notes_internes?: string;
  bl_signe_url?: string;
  signe_par?: string;
  date_signature?: string;
  created_at: string;
}

export default function BLDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [bl, setBL] = useState<BL | null>(null);
  const [lignes, setLignes] = useState<LigneBL[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    async function fetchBL() {
      const { data: blData } = await supabase
        .from('bons_livraison')
        .select('*, clients(nom), ventes(numero), devis(numero)')
        .eq('id', params.id)
        .single();

      if (blData) {
        setBL({
          ...blData,
          client_nom: blData.clients?.nom,
          facture_numero: blData.ventes?.numero,
          devis_numero: blData.devis?.numero,
        });
      }

      const { data: lignesData } = await supabase
        .from('lignes_bl')
        .select('*, numeros_serie_bl(numero_serie)')
        .eq('bl_id', params.id)
        .order('ordre');

      setLignes(lignesData || []);
      setLoading(false);
    }
    fetchBL();
  }, [params.id]);

  const getStatutBadge = (statut: string) => {
    switch (statut) {
      case 'livre':
        return { color: 'bg-green-100 text-green-700', icon: CheckCircle, label: 'Livré' };
      case 'livre_partiellement':
        return { color: 'bg-orange-100 text-orange-700', icon: Clock, label: 'Livré partiellement' };
      case 'en_cours_livraison':
        return { color: 'bg-amber-100 text-amber-700', icon: Clock, label: 'En cours de livraison' };
      case 'valide':
        return { color: 'bg-blue-100 text-blue-700', icon: CheckCircle, label: 'Validé' };
      case 'annule':
        return { color: 'bg-red-100 text-red-700', icon: XCircle, label: 'Annulé' };
      case 'brouillon':
        return { color: 'bg-gray-100 text-gray-700', icon: FileText, label: 'Brouillon' };
      default:
        return { color: 'bg-gray-100 text-gray-700', icon: FileText, label: statut };
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    if (!bl) return;

    try {
      const blData = {
        numero: bl.numero || 'Brouillon',
        date_livraison: bl.date_livraison,
        client_nom: bl.clients?.nom || 'Client',
        adresse_livraison: bl.adresse_livraison,
        contact_livraison: bl.contact_livraison,
        facture_numero: bl.facture_numero,
        ref_bon_commande_client: bl.ref_bon_commande_client,
        livreur: bl.livreur,
        mode_livraison: bl.mode_livraison,
        observations: bl.observations,
        lignes: lignes.map(l => ({
          designation: l.designation,
          description: l.description,
          qte_commandee: l.qte_commandee,
          qte_livree: l.qte_livree,
          numeros_serie: l.numeros_serie?.map(ns => ns.numero_serie),
        })),
        estBrouillon: bl.statut === 'brouillon',
      };

      const doc = await generateBLPDF(blData);
      const clientName = bl.clients?.nom?.replace(/[^a-zA-Z0-9]/g, '_') || 'Client';
      doc.save(`BL_${bl.numero || 'Brouillon'}_${clientName}.pdf`);

      await Swal.fire({
        title: 'Succès !',
        text: 'Le PDF du BL a été généré',
        icon: 'success',
        confirmButtonColor: SWEETALERT_CONFIG.successButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });
    } catch (error) {
      await Swal.fire({
        title: 'Erreur',
        text: 'Erreur lors de la génération du PDF',
        icon: 'error',
        confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });
    }
  };

  const handleUploadBLSigne = async () => {
    const { value: file } = await Swal.fire({
      title: 'Uploader le BL signé',
      input: 'file',
      inputAttributes: {
        accept: 'image/*,application/pdf',
      },
      showCancelButton: true,
      confirmButtonText: 'Uploader',
      cancelButtonText: 'Annuler',
      confirmButtonColor: SWEETALERT_CONFIG.confirmButtonColor,
      cancelButtonColor: SWEETALERT_CONFIG.cancelButtonColor,
      customClass: SWEETALERT_CONFIG.customClass,
    });

    if (file) {
      setUploading(true);
      try {
        const fileName = `bl/${new Date().getFullYear()}/${bl?.numero}.${file.name.split('.').pop()}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('documents')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('documents')
          .getPublicUrl(fileName);

        await supabase.from('bons_livraison').update({
          bl_signe_url: publicUrl,
          signe_par: 'Client',
          date_signature: new Date().toISOString(),
          statut: 'livre',
        }).eq('id', params.id);

        setBL(prev => prev ? { ...prev, bl_signe_url: publicUrl, signe_par: 'Client', date_signature: new Date().toISOString(), statut: 'livre' } : null);

        await Swal.fire({
          title: 'Uploadé !',
          text: 'Le BL signé a été uploadé avec succès',
          icon: 'success',
          confirmButtonColor: SWEETALERT_CONFIG.successButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
      } catch (error) {
        await Swal.fire({
          title: 'Erreur',
          text: 'Erreur lors de l\'upload du BL signé',
          icon: 'error',
          confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
      } finally {
        setUploading(false);
      }
    }
  };

  const handleCreerReliquat = async () => {
    if (!bl) return;

    const result = await Swal.fire({
      title: 'Créer le reliquat',
      text: 'Voulez-vous créer un nouveau BL avec les quantités restantes ?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: SWEETALERT_CONFIG.confirmButtonColor,
      cancelButtonColor: SWEETALERT_CONFIG.cancelButtonColor,
      confirmButtonText: 'Oui, créer',
      cancelButtonText: 'Annuler',
      customClass: SWEETALERT_CONFIG.customClass,
    });

    if (result.isConfirmed) {
      const lignesReliquat = lignes.filter(l => l.qte_commandee - l.qte_livree > 0);

      if (lignesReliquat.length === 0) {
        await Swal.fire({
          title: 'Info',
          text: 'Il ne reste aucune quantité à livrer sur ce BL.',
          icon: 'info',
          confirmButtonColor: SWEETALERT_CONFIG.successButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
        return;
      }

      try {
        if (!bl.entite_emettrice_id) throw new Error('Entité émettrice manquante');

        const numero = await blService.genererNumeroBL(bl.entite_emettrice_id);

        const { data: newBL, error: blError } = await supabase
          .from('bons_livraison')
          .insert({
            numero,
            entite_emettrice_id: bl.entite_emettrice_id,
            statut: 'brouillon',
            date_livraison: new Date().toISOString().split('T')[0],
            client_id: bl.client_id,
            adresse_livraison: bl.adresse_livraison,
            contact_livraison: bl.contact_livraison,
            facture_id: bl.facture_id || null,
            devis_id: bl.devis_id || null,
            ref_bon_commande_client: bl.ref_bon_commande_client,
            livreur: bl.livreur,
            mode_livraison: bl.mode_livraison,
            observations: `Reliquat du BL ${bl.numero}`,
            notes_internes: bl.notes_internes,
          })
          .select()
          .single();

        if (blError) throw blError;

        for (const [index, ligne] of lignesReliquat.entries()) {
          const { error: ligneError } = await supabase
            .from('lignes_bl')
            .insert({
              bl_id: newBL.id,
              produit_id: ligne.produit_id || null,
              designation: ligne.designation,
              description: ligne.description,
              qte_commandee: ligne.qte_commandee - ligne.qte_livree,
              qte_livree: 0,
              ordre: index,
            });

          if (ligneError) throw ligneError;
        }

        await Swal.fire({
          title: 'Reliquat créé !',
          text: `Le BL ${numero} a été créé comme brouillon avec les quantités restantes.`,
          icon: 'success',
          confirmButtonColor: SWEETALERT_CONFIG.successButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });

        router.push(`/gestion-commerciale/bl/${newBL.id}`);
      } catch (error) {
        await Swal.fire({
          title: 'Erreur',
          text: 'Erreur lors de la création du reliquat',
          icon: 'error',
          confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
      }
    }
  };

  const handleDelete = async () => {
    if (!bl) return;

    const result = await Swal.fire({
      title: 'Etes-vous sûr ?',
      text: `Vous êtes sur le point de supprimer le BL "${bl.numero}". Cette action est irréversible !`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: SWEETALERT_CONFIG.confirmButtonColor,
      cancelButtonColor: SWEETALERT_CONFIG.cancelButtonColor,
      confirmButtonText: 'Oui, supprimer',
      cancelButtonText: 'Annuler',
      customClass: SWEETALERT_CONFIG.customClass,
    });

    if (result.isConfirmed) {
      try {
        await supabase.from('bons_livraison').delete().eq('id', params.id);
        await Swal.fire({
          title: 'Supprimé !',
          text: 'Le BL a été supprimé avec succès',
          icon: 'success',
          confirmButtonColor: SWEETALERT_CONFIG.successButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
        router.push('/gestion-commerciale/bl');
      } catch (error) {
        await Swal.fire({
          title: 'Erreur',
          text: 'Erreur lors de la suppression du BL',
          icon: 'error',
          confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 flex items-center justify-center">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  if (!bl) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 flex items-center justify-center">
        <div className="text-slate-600">BL non trouvé</div>
      </div>
    );
  }

  const badge = getStatutBadge(bl.statut);
  const Icon = badge.icon;

  const totalCommande = lignes.reduce((sum, l) => sum + l.qte_commandee, 0);
  const totalLivree = lignes.reduce((sum, l) => sum + l.qte_livree, 0);
  const estLivraisonPartielle = totalLivree < totalCommande && totalLivree > 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-6"
        >
          <Link href="/gestion-commerciale/bl">
            <button className="flex items-center gap-2 text-slate-600 hover:text-[#1D4ED8] transition-colors">
              <ArrowLeft className="w-5 h-5" />
              Retour aux BL
            </button>
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden"
        >
          <div className="p-6 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{bl.numero || 'Brouillon'}</h1>
              <p className="text-slate-600 mt-1">BL pour {bl.clients?.nom || 'Client inconnu'}</p>
            </div>
            <div className="flex gap-2">
              <Link href={`/gestion-commerciale/bl/${bl.id}/edit`}>
                <Button variant="outline">
                  <Edit className="w-4 h-4 mr-2" />
                  Modifier
                </Button>
              </Link>
              <Button variant="outline" onClick={handlePrint}>
                <Printer className="w-4 h-4 mr-2" />
                Imprimer
              </Button>
              <Button variant="outline" onClick={handleDownloadPDF}>
                <Download className="w-4 h-4 mr-2" />
                PDF
              </Button>
              <Button variant="outline" onClick={handleUploadBLSigne} disabled={uploading}>
                <Upload className="w-4 h-4 mr-2" />
                {uploading ? 'Upload...' : 'BL signé'}
              </Button>
              {estLivraisonPartielle && (
                <Button variant="outline" onClick={handleCreerReliquat}>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Reliquat
                </Button>
              )}
              <Button
                variant="outline"
                onClick={handleDelete}
                className="text-red-600 hover:text-red-700"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-slate-600 mb-1">Date de livraison</p>
                <p className="font-semibold text-slate-900">{new Date(bl.date_livraison).toLocaleDateString('fr-FR')}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-slate-600 mb-1">Statut</p>
                <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${badge.color}`}>
                  <Icon className="w-3 h-3" />
                  {badge.label}
                </span>
              </div>
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-slate-600 mb-1">Mode de livraison</p>
                <p className="font-semibold text-slate-900">
                  {bl.mode_livraison === 'sur site' ? 'Sur site' : bl.mode_livraison === 'retrait_magasin' ? 'Retrait magasin' : 'Transporteur'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-slate-600 mb-1">Adresse de livraison</p>
                <p className="font-semibold text-slate-900">{bl.adresse_livraison || 'Non spécifiée'}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-slate-600 mb-1">Contact de livraison</p>
                <p className="font-semibold text-slate-900">{bl.contact_livraison || 'Non spécifié'}</p>
              </div>
              {bl.livreur && (
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-600 mb-1">Livreur</p>
                  <p className="font-semibold text-slate-900">{bl.livreur}</p>
                </div>
              )}
              {bl.ref_bon_commande_client && (
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-600 mb-1">Réf. bon de commande client</p>
                  <p className="font-semibold text-slate-900">{bl.ref_bon_commande_client}</p>
                </div>
              )}
              {bl.facture_numero && (
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-600 mb-1">Réf. facture</p>
                  <Link href={`/gestion-commerciale/ventes/${bl.facture_id}`} className="font-semibold text-[#1D4ED8] hover:underline">
                    {bl.facture_numero}
                  </Link>
                </div>
              )}
              {bl.devis_numero && (
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm text-slate-600 mb-1">Réf. devis</p>
                  <Link href={`/gestion-commerciale/devis/${bl.devis_id}`} className="font-semibold text-[#1D4ED8] hover:underline">
                    {bl.devis_numero}
                  </Link>
                </div>
              )}
            </div>

            <div className="mb-8">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Lignes de livraison</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">#</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Désignation</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase">Qté commandée</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase">Qté livrée</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Numéros de série</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lignes.map((ligne, index) => (
                      <tr key={ligne.id} className="border-b border-slate-100">
                        <td className="px-4 py-3 text-sm text-slate-900">{index + 1}</td>
                        <td className="px-4 py-3 text-sm text-slate-900">
                          {ligne.designation}
                          {ligne.description && (
                            <p className="text-xs text-slate-500 italic">{ligne.description}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-right text-slate-600">{ligne.qte_commandee}</td>
                        <td className={`px-4 py-3 text-sm text-right font-medium ${ligne.qte_livree < ligne.qte_commandee ? 'text-orange-600' : 'text-slate-900'}`}>
                          {ligne.qte_livree}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-600">
                          {ligne.numeros_serie && ligne.numeros_serie.length > 0 ? (
                            <div className="text-xs">
                              {ligne.numeros_serie.map((ns, i) => (
                                <div key={ns.id}>{ns.numero_serie}</div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50">
                    <tr>
                      <td colSpan={2} className="px-4 py-3 text-sm font-semibold text-slate-900">Total</td>
                      <td className="px-4 py-3 text-sm font-semibold text-slate-900 text-right">{totalCommande}</td>
                      <td className={`px-4 py-3 text-sm font-semibold text-right ${totalLivree < totalCommande ? 'text-orange-600' : 'text-green-600'}`}>
                        {totalLivree}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {bl.observations && (
              <div className="mb-8">
                <h3 className="text-lg font-bold text-slate-900 mb-2">Observations</h3>
                <p className="text-slate-600">{bl.observations}</p>
              </div>
            )}

            {bl.bl_signe_url && (
              <div className="mb-8">
                <h3 className="text-lg font-bold text-slate-900 mb-2">BL signé</h3>
                <div className="flex items-center gap-4">
                  <a href={bl.bl_signe_url} target="_blank" rel="noopener noreferrer" className="text-[#1D4ED8] hover:underline">
                    Voir le BL signé
                  </a>
                  {bl.signe_par && (
                    <span className="text-sm text-slate-600">Signé par {bl.signe_par} le {new Date(bl.date_signature || '').toLocaleDateString('fr-FR')}</span>
                  )}
                </div>
              </div>
            )}

            {bl.notes_internes && (
              <div className="mb-8">
                <h3 className="text-lg font-bold text-slate-900 mb-2">Notes internes</h3>
                <p className="text-slate-600">{bl.notes_internes}</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
