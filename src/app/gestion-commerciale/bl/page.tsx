'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FileText, Plus, Search, Filter, ArrowLeft, Edit, Eye, Clock, CheckCircle, XCircle, Send, Trash2, Download, Mail, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/PageHeader';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import Swal from 'sweetalert2';
import { SWEETALERT_CONFIG } from '@/lib/constants';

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
  facture_id?: string;
  devis_id?: string;
  ref_bon_commande_client?: string;
  livreur?: string;
  mode_livraison: 'sur site' | 'retrait_magasin' | 'transporteur';
  observations?: string;
  notes_internes?: string;
  bl_signe_url?: string;
  clients?: { nom: string };
}
  signe_par?: string;
  date_signature?: string;
  created_at: string;
}

export default function BLPage() {
  const [bls, setBLs] = useState<BL[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatut, setFilterStatut] = useState<'all' | 'brouillon' | 'valide' | 'en_cours_livraison' | 'livre' | 'livre_partiellement' | 'annule'>('all');

  useEffect(() => {
    async function fetchBLs() {
      const { data } = await supabase
        .from('bons_livraison')
        .select('*, clients(nom)')
        .order('created_at', { ascending: false });
      setBLs(data || []);
      setLoading(false);
    }
    fetchBLs();
  }, []);

  const filteredBLs = bls.filter(bl => {
    const matchesSearch = bl.numero.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (bl.clients?.nom && bl.clients.nom.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatut = filterStatut === 'all' || bl.statut === filterStatut;
    return matchesSearch && matchesStatut;
  });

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

  const handleDelete = async (id: string, numero: string) => {
    const result = await Swal.fire({
      title: 'Etes-vous sur ?',
      text: `Vous etes sur le point de supprimer le BL "${numero}". Cette action est irreversible !`,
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
        await supabase.from('bons_livraison').delete().eq('id', id);
        setBLs(bls.filter(bl => bl.id !== id));
        await Swal.fire({
          title: 'Supprime !',
          text: 'Le BL a ete supprime avec succes.',
          icon: 'success',
          confirmButtonColor: SWEETALERT_CONFIG.successButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
      } catch (err) {
        await Swal.fire({
          title: 'Erreur',
          text: 'Erreur lors de la suppression du BL.',
          icon: 'error',
          confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
      }
    }
  };

  const handleUpdateStatut = async (bl: BL) => {
    const { value: statut } = await Swal.fire({
      title: 'Modifier le statut',
      input: 'select',
      inputOptions: {
        'brouillon': 'Brouillon',
        'valide': 'Validé',
        'en_cours_livraison': 'En cours de livraison',
        'livre': 'Livré',
        'livre_partiellement': 'Livré partiellement',
        'annule': 'Annulé',
      },
      inputValue: bl.statut,
      showCancelButton: true,
      confirmButtonText: 'Modifier',
      cancelButtonText: 'Annuler',
      confirmButtonColor: SWEETALERT_CONFIG.confirmButtonColor,
      cancelButtonColor: SWEETALERT_CONFIG.cancelButtonColor,
      customClass: SWEETALERT_CONFIG.customClass,
    });

    if (statut) {
      try {
        await supabase.from('bons_livraison').update({ statut }).eq('id', bl.id);
        setBLs(bls.map(b => b.id === bl.id ? { ...b, statut } : b));
        await Swal.fire({
          title: 'Modifie !',
          text: 'Le statut du BL a ete modifie avec succes.',
          icon: 'success',
          confirmButtonColor: SWEETALERT_CONFIG.successButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
      } catch (err) {
        await Swal.fire({
          title: 'Erreur',
          text: 'Erreur lors de la modification du statut.',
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
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="inline-block w-16 h-16 border-4 border-[#D4AF37] border-t-transparent rounded-full mb-4"
          />
          <p className="text-slate-600 font-medium">Chargement des BL...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <PageHeader
        title="Bordereaux de Livraison"
        description="Gerez les bons de livraison de GROUP MI"
        actionHref="/gestion-commerciale/bl/create"
        actionLabel="Nouveau BL"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl p-6 shadow-lg border border-slate-200 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Rechercher un BL..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 transition-all duration-300"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select
                value={filterStatut}
                onChange={(e) => setFilterStatut(e.target.value as typeof filterStatut)}
                className="px-4 py-3 rounded-xl border border-slate-300 focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20 transition-all duration-300"
              >
                <option value="all">Tous les statuts</option>
                <option value="brouillon">Brouillon</option>
                <option value="valide">Validé</option>
                <option value="en_cours_livraison">En cours de livraison</option>
                <option value="livre">Livré</option>
                <option value="livre_partiellement">Livré partiellement</option>
                <option value="annule">Annulé</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBLs.map((bl, index) => {
            const { color, icon: Icon, label } = getStatutBadge(bl.statut);
            return (
              <motion.div
                key={bl.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="relative"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-amber-100 to-white rounded-2xl transform rotate-1" />
                <div className="relative bg-gradient-to-br from-white to-slate-50 rounded-2xl p-6 shadow-lg hover:shadow-2xl border border-slate-100 hover:border-amber-200 transition-all duration-500 overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-amber-100/50 to-transparent rounded-full blur-2xl" />
                  
                  <div className="flex items-start gap-4 mb-4 relative">
                    <motion.div
                      whileHover={{ rotate: 360, scale: 1.1 }}
                      transition={{ duration: 0.6 }}
                      className="w-14 h-14 bg-gradient-to-br from-[#D4AF37] to-[#B89B6E] rounded-xl flex items-center justify-center shadow-lg flex-shrink-0"
                    >
                      <Truck className="w-7 h-7 text-white" />
                    </motion.div>
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-slate-900 mb-1">{bl.numero}</h3>
                      <p className="text-sm text-slate-600">{bl.clients?.nom || 'Client inconnu'}</p>
                    </div>
                    <span className={`inline-flex px-3 py-1 text-xs font-medium rounded-full ${color}`}>
                      {label}
                    </span>
                  </div>

                  <div className="space-y-2 relative">
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Clock className="w-4 h-4" />
                      {new Date(bl.date_livraison).toLocaleDateString('fr-FR')}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Truck className="w-4 h-4" />
                      {bl.mode_livraison === 'sur site' ? 'Sur site' : bl.mode_livraison === 'retrait_magasin' ? 'Retrait magasin' : 'Transporteur'}
                    </div>
                    {bl.livreur && (
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <span className="font-medium">Livreur:</span> {bl.livreur}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 mt-4 pt-4 border-t border-slate-200">
                    <Link href={`/gestion-commerciale/bl/${bl.id}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full text-blue-600 hover:text-blue-700">
                        <Eye className="w-4 h-4 mr-2" />
                        Voir
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleUpdateStatut(bl)}
                      className="text-amber-600 hover:text-amber-700"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(bl.id, bl.numero)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {filteredBLs.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center py-16"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="inline-block w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mb-4"
            >
              <Truck className="w-10 h-10 text-amber-600" />
            </motion.div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Aucun BL</h3>
            <p className="text-slate-600 mb-6">Commencez par creer un BL ou transformer un devis accepte.</p>
            <Link href="/gestion-commerciale/devis">
              <Button className="bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white">
                Voir les devis
              </Button>
            </Link>
          </motion.div>
        )}
      </div>
    </div>
  );
}
