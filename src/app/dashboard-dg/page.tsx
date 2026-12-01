'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { DollarSign, TrendingUp, FileText, ClipboardCheck, AlertCircle, ArrowUpRight, Building2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';

export default function DashboardDGPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [selectedPole, setSelectedPole] = useState<'all' | 'ingénierie informatique' | 'génie civil et BTP' | 'transition énergétique' | 'trading international' | 'agrobusiness' | 'centre d\'incubation et d\'impulsion des entreprises'>('all');

  const [stats, setStats] = useState({
    totalCA: 0,
    impayes: 0,
    devisEnCours: 0,
    agrements: 0,
    agrementsParStatut: {
      Soumise: 0,
      'En examen': 0,
      Approuvée: 0,
      Refusée: 0,
    },
    caParPole: {} as Record<string, number>,
    impayesParPole: {} as Record<string, number>,
  });

  useEffect(() => {
    if (user?.role !== 'direction_generale') {
      return;
    }
    fetchStats();
  }, [user, selectedPole]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      // Récupérer le CA total par pôle
      const { data: ventes } = await supabase
        .from('ventes')
        .select('pole, total, statut')
        .in('statut', ['payée', 'émise', 'en cours de paiement']);

      const caParPole: Record<string, number> = {};
      let totalCA = 0;
      let totalImpayes = 0;

      ventes?.forEach((vente: any) => {
        const pole = vente.pole || 'Sans pôle';
        if (!caParPole[pole]) caParPole[pole] = 0;
        caParPole[pole] += vente.total || 0;
        totalCA += vente.total || 0;

        if (vente.statut === 'impayée') {
          totalImpayes += vente.total || 0;
        }
      });

      // Récupérer les devis en cours
      const { count: devisEnCours } = await supabase
        .from('devis')
        .select('*', { count: 'exact', head: true })
        .eq('statut', 'brouillon');

      // Récupérer les agréments
      const { data: agrements } = await supabase
        .from('demandes_agrement')
        .select('statut');

      const agrementsParStatut = {
        Soumise: 0,
        'En examen': 0,
        Approuvée: 0,
        Refusée: 0,
      };

      agrements?.forEach((agrement: any) => {
        if (agrement.statut && agrementsParStatut[agrement.statut as keyof typeof agrementsParStatut] !== undefined) {
          agrementsParStatut[agrement.statut as keyof typeof agrementsParStatut]++;
        }
      });

      setStats({
        totalCA,
        impayes: totalImpayes,
        devisEnCours: devisEnCours || 0,
        agrements: agrements?.length || 0,
        agrementsParStatut,
        caParPole,
        impayesParPole: caParPole, // Simplifié pour l'instant
      });
    } catch (error) {
      console.error('Erreur chargement stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCA = selectedPole === 'all' ? stats.totalCA : (stats.caParPole[selectedPole] || 0);
  const filteredImpayes = selectedPole === 'all' ? stats.impayes : (stats.caParPole[selectedPole] || 0) * 0.1; // Approximation

  if (user?.role !== 'direction_generale') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-amber-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-slate-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Accès réservé</h1>
          <p className="text-slate-600">Cette page est réservée à la Direction Générale.</p>
          <Link href="/dashboard">
            <button className="mt-4 px-6 py-2 bg-[#1D4ED8] text-white rounded-xl hover:bg-[#2563EB] transition-colors">
              Retour au tableau de bord
            </button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-amber-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="text-3xl font-bold bg-gradient-to-r from-[#1D4ED8] to-[#D4AF37] bg-clip-text text-transparent mb-2">
            Tableau de bord Direction Générale
          </h1>
          <p className="text-slate-600 mb-8">Vue d'ensemble de l'activité de GROUP MI</p>

          {/* Sélecteur de pôle */}
          <div className="mb-8">
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setSelectedPole('all')}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  selectedPole === 'all' ? 'bg-[#1D4ED8] text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                Tous les pôles
              </button>
              <button
                onClick={() => setSelectedPole('ingénierie informatique')}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  selectedPole === 'ingénierie informatique' ? 'bg-[#1D4ED8] text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                ING
              </button>
              <button
                onClick={() => setSelectedPole('génie civil et BTP')}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  selectedPole === 'génie civil et BTP' ? 'bg-[#1D4ED8] text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                BTP
              </button>
              <button
                onClick={() => setSelectedPole('transition énergétique')}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  selectedPole === 'transition énergétique' ? 'bg-[#1D4ED8] text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                ENR
              </button>
              <button
                onClick={() => setSelectedPole('trading international')}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  selectedPole === 'trading international' ? 'bg-[#1D4ED8] text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                TRD
              </button>
              <button
                onClick={() => setSelectedPole('agrobusiness')}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  selectedPole === 'agrobusiness' ? 'bg-[#1D4ED8] text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                AGR
              </button>
              <button
                onClick={() => setSelectedPole('centre d\'incubation et d\'impulsion des entreprises')}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  selectedPole === 'centre d\'incubation et d\'impulsion des entreprises' ? 'bg-[#1D4ED8] text-white' : 'bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                CIIE
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-600">Chargement...</div>
          ) : (
            <div className="space-y-6">
              {/* KPIs principaux */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.1 }}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-lg"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#2563EB] flex items-center justify-center">
                      <DollarSign className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-1 rounded-full">
                      +0%
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-1">
                    {filteredCA.toLocaleString('fr-FR')} FCFA
                  </h3>
                  <p className="text-sm text-slate-600">Chiffre d'affaires</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-lg"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#EF4444] to-[#DC2626] flex items-center justify-center">
                      <AlertCircle className="w-6 h-6 text-white" />
                    </div>
                  <span className="text-xs font-semibold text-red-600 bg-red-50 px-2 py-1 rounded-full">
                      Urgent
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-1">
                    {filteredImpayes.toLocaleString('fr-FR')} FCFA
                  </h3>
                  <p className="text-sm text-slate-600">Impayés</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.3 }}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-lg"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#B89B6E] flex items-center justify-center">
                      <FileText className="w-6 h-6 text-white" />
                    </div>
                  <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
                      En cours
                  </span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-1">
                    {stats.devisEnCours}
                  </h3>
                  <p className="text-sm text-slate-600">Devis en cours</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.4 }}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-lg"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center">
                      <ClipboardCheck className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-xs font-semibold text-purple-600 bg-purple-50 px-2 py-1 rounded-full">
                      Total
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-1">
                    {stats.agrements}
                  </h3>
                  <p className="text-sm text-slate-600">Agréments</p>
                </motion.div>
              </div>

              {/* Agréments par statut */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5 }}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-lg"
              >
                <h3 className="text-xl font-bold text-slate-900 mb-4">Répartition des agréments</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-gray-100 rounded-xl">
                    <p className="text-2xl font-bold text-slate-900">{stats.agrementsParStatut.Soumise}</p>
                    <p className="text-sm text-slate-600">Soumise</p>
                  </div>
                  <div className="text-center p-4 bg-purple-100 rounded-xl">
                    <p className="text-2xl font-bold text-slate-900">{stats.agrementsParStatut['En examen']}</p>
                    <p className="text-sm text-slate-600">En examen</p>
                  </div>
                  <div className="text-center p-4 bg-green-100 rounded-xl">
                    <p className="text-2xl font-bold text-slate-900">{stats.agrementsParStatut.Approuvée}</p>
                    <p className="text-sm text-slate-600">Approuvée</p>
                  </div>
                  <div className="text-center p-4 bg-red-100 rounded-xl">
                    <p className="text-2xl font-bold text-slate-900">{stats.agrementsParStatut.Refusée}</p>
                    <p className="text-sm text-slate-600">Refusée</p>
                  </div>
                </div>
              </motion.div>

              {/* CA par pôle */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.6 }}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-lg"
              >
                <h3 className="text-xl font-bold text-slate-900 mb-4">CA par pôle</h3>
                <div className="space-y-3">
                  {Object.entries(stats.caParPole).map(([pole, ca]) => (
                    <div key={pole} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                      <div className="flex items-center gap-3">
                        <Building2 className="w-5 h-5 text-[#1D4ED8]" />
                        <span className="font-medium text-slate-900">{pole}</span>
                      </div>
                      <span className="font-bold text-slate-900">{ca.toLocaleString('fr-FR')} FCFA</span>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Liens rapides */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.7 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-6"
              >
                <Link href="/commercial/demandes-agrement">
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
                    <div className="flex items-center gap-3">
                      <ClipboardCheck className="w-6 h-6 text-[#1D4ED8]" />
                      <div>
                        <h3 className="font-bold text-slate-900">Agréments</h3>
                        <p className="text-sm text-slate-600">Gérer les demandes</p>
                      </div>
                      <ArrowUpRight className="w-5 h-5 text-slate-400 ml-auto" />
                    </div>
                  </div>
                </Link>
                <Link href="/gestion-commerciale/devis">
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
                    <div className="flex items-center gap-3">
                      <FileText className="w-6 h-6 text-[#D4AF37]" />
                      <div>
                        <h3 className="font-bold text-slate-900">Devis</h3>
                        <p className="text-sm text-slate-600">Créer des devis</p>
                      </div>
                      <ArrowUpRight className="w-5 h-5 text-slate-400 ml-auto" />
                    </div>
                  </div>
                </Link>
                <Link href="/gestion-commerciale/ventes/historique">
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-lg hover:shadow-xl transition-shadow cursor-pointer">
                    <div className="flex items-center gap-3">
                      <DollarSign className="w-6 h-6 text-[#10B981]" />
                      <div>
                        <h3 className="font-bold text-slate-900">Factures</h3>
                        <p className="text-sm text-slate-600">Gérer la facturation</p>
                      </div>
                      <ArrowUpRight className="w-5 h-5 text-slate-400 ml-auto" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
