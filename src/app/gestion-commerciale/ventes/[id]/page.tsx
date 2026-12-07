'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, ShoppingCart, Edit, Receipt, Printer, Download, Package, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { createPDFWithTemplate, addCenteredTitle, addMetadata, addPagination, getStandardTableConfig, formatDate, formatMontant } from '@/lib/pdf/pdfLayout';
import autoTable from 'jspdf-autotable';
import { paymentService } from '@/lib/services/paymentService';
import PaymentModal from '@/components/PaymentModal';
import Swal from 'sweetalert2';
import { SWEETALERT_CONFIG } from '@/lib/constants';

interface LigneVente {
  id: string;
  produit_id: string;
  quantite: number;
  prix_unitaire: number;
  produits?: {
    designation: string;
    reference: string;
    image_url?: string;
  };
}

interface Vente {
  id: string;
  numero: string;
  date: string;
  client_id: string;
  client_nom?: string;
  total: number;
  mode_paiement: string;
}

export default function VenteDetailPage() {
  const params = useParams();
  const [vente, setVente] = useState<Vente | null>(null);
  const [lignes, setLignes] = useState<LigneVente[]>([]);
  const [loading, setLoading] = useState(true);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [totalPaye, setTotalPaye] = useState(0);

  useEffect(() => {
    async function fetchVente() {
      const { data: venteData } = await supabase
        .from('ventes')
        .select('*, clients(*)')
        .eq('id', params.id)
        .single();

      if (venteData) {
        setVente(venteData);
      }

      const { data: lignesData } = await supabase
        .from('lignes_vente')
        .select('*, produits(designation, reference, image_url)')
        .eq('vente_id', params.id);

      setLignes(lignesData || []);

      // Charger les paiements
      if (venteData) {
        const paye = await paymentService.getTotalPaye(venteData.id);
        setTotalPaye(paye);
      }

      setLoading(false);
    }
    fetchVente();
  }, [params.id]);

  const handleExportPDF = async () => {
    if (!vente) return;

    try {
      const { doc } = await createPDFWithTemplate('portrait', {
        title: `FACTURE N° ${vente.numero}`,
        date: formatDate(vente.date),
      });

      addCenteredTitle(doc, `FACTURE N° ${vente.numero}`, 15);

      const tableData = lignes.map((ligne, index) => [
        (index + 1).toString(),
        ligne.produits?.reference || 'N/A',
        ligne.produits?.designation || 'N/A',
        ligne.quantite.toString(),
        formatMontant(ligne.prix_unitaire),
        formatMontant(ligne.quantite * ligne.prix_unitaire),
      ]);

      autoTable(doc, {
        startY: 35,
        head: [['#', 'Réf.', 'Désignation', 'Quantité', 'P.U. HT', 'Total HT']],
        body: tableData,
        foot: [
          ['', '', '', '', 'Total', formatMontant(vente.total)],
        ],
        theme: 'grid' as const,
        styles: {
          fontSize: 9,
          cellPadding: 3,
          valign: 'middle',
          lineColor: [200, 200, 200],
          lineWidth: 0.1,
          overflow: 'linebreak' as const,
        },
        headStyles: {
          fillColor: [51, 51, 51],
          textColor: 255,
          fontStyle: 'bold',
        },
        columnStyles: {
          0: { halign: 'center', cellWidth: 10 },
          1: { halign: 'center', cellWidth: 15 },
          2: { halign: 'left', cellWidth: 60 },
          3: { halign: 'center', cellWidth: 20 },
          4: { halign: 'right', cellWidth: 30 },
          5: { halign: 'right', cellWidth: 30 },
        },
      });

      const totalPages = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        (doc as any).setPage(i);
        const pageWidth = (doc as any).internal.pageSize.getWidth();
        const pageHeight = (doc as any).internal.pageSize.getHeight();
        (doc as any).setFontSize(8);
        (doc as any).setTextColor(150, 150, 150);
        (doc as any).text(`Page ${i} / ${totalPages}`, pageWidth - 20 - 15, pageHeight - 30 - 5, { align: 'right' });
      }

      doc.save(`Facture_${vente.numero}.pdf`);

      await Swal.fire({
        title: 'Succès !',
        text: 'Le PDF a été généré',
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

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 flex items-center justify-center">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  if (!vente) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 flex items-center justify-center">
        <div className="text-slate-600">Vente non trouvée</div>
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
          <Link href="/gestion-commerciale/ventes">
            <button className="flex items-center gap-2 text-slate-600 hover:text-[#1D4ED8] transition-colors">
              <ArrowLeft className="w-5 h-5" />
              Retour aux ventes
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
              <h1 className="text-2xl font-bold text-slate-900">{vente.numero}</h1>
              <p className="text-slate-600 mt-1">Vente pour {vente.client_nom || 'Client inconnu'}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setPaymentModalOpen(true)}>
                <DollarSign className="w-4 h-4 mr-2" />
                Enregistrer paiement
              </Button>
              <Link href={`/gestion-commerciale/ventes/${vente.id}/edit`}>
                <Button variant="outline">
                  <Edit className="w-4 h-4 mr-2" />
                  Modifier
                </Button>
              </Link>
              <Button variant="outline" onClick={handlePrint}>
                <Printer className="w-4 h-4 mr-2" />
                Imprimer
              </Button>
              <Button variant="outline" onClick={handleExportPDF}>
                <Download className="w-4 h-4 mr-2" />
                PDF
              </Button>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-slate-600 mb-1">Date</p>
                <p className="font-semibold text-slate-900">{new Date(vente.date).toLocaleDateString('fr-FR')}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-slate-600 mb-1">Mode de paiement</p>
                <p className="font-semibold text-slate-900 capitalize">{vente.mode_paiement}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-slate-600 mb-1">Total</p>
                <p className="font-semibold text-slate-900">{vente.total.toLocaleString('fr-FR')} FCFA</p>
              </div>
            </div>

            <div className="mb-8">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Articles vendus</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Photo</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Référence</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Désignation</th>
                      <th className="px-6 py-3 text-right text-xs font-semibold text-slate-600 uppercase">Quantité</th>
                      <th className="px-6 py-3 text-right text-xs font-semibold text-slate-600 uppercase">Prix unitaire</th>
                      <th className="px-6 py-3 text-right text-xs font-semibold text-slate-600 uppercase">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lignes.map((ligne, index) => (
                      <motion.tr
                        key={ligne.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.4, delay: 0.3 + index * 0.05 }}
                        className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                      >
                        <td className="px-6 py-4 text-sm text-slate-900">
                          {ligne.produits?.image_url ? (
                            <img
                              src={ligne.produits.image_url}
                              alt={ligne.produits.designation}
                              className="w-16 h-16 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-lg bg-slate-200 flex items-center justify-center">
                              <Package className="w-8 h-8 text-slate-400" />
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-900 font-medium">
                          {ligne.produits?.reference || 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-900">
                          {ligne.produits?.designation || 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-sm text-right text-slate-600">{ligne.quantite}</td>
                        <td className="px-6 py-4 text-sm text-right text-slate-600">
                          {ligne.prix_unitaire.toLocaleString('fr-FR')} FCFA
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-right text-slate-900">
                          {(ligne.quantite * ligne.prix_unitaire).toLocaleString('fr-FR')} FCFA
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end">
              <div className="w-64 space-y-2">
                <div className="flex justify-between text-sm text-slate-600">
                  <span>Payé</span>
                  <span>{totalPaye.toLocaleString('fr-FR')} FCFA</span>
                </div>
                <div className="flex justify-between text-sm text-slate-600">
                  <span>Reste à payer</span>
                  <span>{(vente.total - totalPaye).toLocaleString('fr-FR')} FCFA</span>
                </div>
                <div className="flex justify-between text-xl font-bold text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total</span>
                  <span>{vente.total.toLocaleString('fr-FR')} FCFA</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <PaymentModal
          isOpen={paymentModalOpen}
          onClose={() => setPaymentModalOpen(false)}
          venteId={vente.id}
          totalTTC={vente.total}
          totalPaye={totalPaye}
          onPaymentSuccess={async () => {
            const paye = await paymentService.getTotalPaye(vente.id);
            setTotalPaye(paye);
          }}
        />
      </div>
    </div>
  );
}
