'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, FileText, Edit, Clock, CheckCircle, XCircle, Send, Printer, Download, Mail, FileDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { generateGMITPDF } from '@/lib/utils/gmiTemplate';
import { generateWordDocument } from '@/lib/utils/wordTemplate';
import Swal from 'sweetalert2';
import { SWEETALERT_CONFIG } from '@/lib/constants';
import { emailService } from '@/lib/services/emailService';

export default function DemandeAgrementDetailPage() {
  const params = useParams();
  const [demande, setDemande] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDemande() {
      const { data } = await supabase
        .from('demandes_agrement')
        .select('*, clients(*)')
        .eq('id', params.id)
        .single();

      setDemande(data);
      setLoading(false);
    }
    fetchDemande();
  }, [params.id]);

  const getStatutBadge = (statut: string) => {
    switch (statut) {
      case 'approuvee':
        return { color: 'bg-green-100 text-green-700', icon: CheckCircle, label: 'Approuvée' };
      case 'refusee':
        return { color: 'bg-red-100 text-red-700', icon: XCircle, label: 'Refusée' };
      case 'soumise':
        return { color: 'bg-blue-100 text-blue-700', icon: Send, label: 'Soumise' };
      case 'en_examen':
        return { color: 'bg-amber-100 text-amber-700', icon: Clock, label: 'En examen' };
      default:
        return { color: 'bg-gray-100 text-gray-700', icon: FileText, label: statut };
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    try {
      const response = await fetch(`/api/agrements/pdf?id=${demande.id}`);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Erreur génération PDF');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Demande_Agrement_${demande.reference || demande.libelle}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      await Swal.fire({
        title: 'Succès !',
        text: 'Le document a été téléchargé',
        icon: 'success',
        confirmButtonColor: SWEETALERT_CONFIG.successButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });
    } catch (error: any) {
      const errorMessage = error.message || 'Erreur lors du téléchargement';
      const hasPlaceholder = errorMessage.includes('n\'a pas été remplacé');

      if (hasPlaceholder) {
        await Swal.fire({
          title: 'Document incomplet',
          html: `
            <p class="text-left mb-4">${errorMessage}</p>
            <p class="text-left"><strong>Solution :</strong> Modifiez la demande pour remplacer tous les champs entre crochets [ ] par du texte réel.</p>
          `,
          icon: 'warning',
          confirmButtonColor: SWEETALERT_CONFIG.confirmButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
      } else {
        await Swal.fire({
          title: 'Erreur',
          text: errorMessage,
          icon: 'error',
          confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
      }
    }
  };

  const handleSendEmail = async () => {
    const { value: formValues } = await Swal.fire({
      title: 'Envoyer par email',
      html: `
        <div style="text-align: left; padding: 0 20px;">
          <label style="display: block; margin-bottom: 8px; font-weight: bold;">Adresse email du destinataire</label>
          <input id="swal-email" type="email" class="swal2-input" placeholder="exemple@email.com" value="${demande.destinataire || ''}" style="margin-bottom: 16px;">
          <label style="display: block; margin-bottom: 8px; font-weight: bold;">Copie carbone (CC)</label>
          <input id="swal-cc" type="text" class="swal2-input" placeholder="email1@example.com, email2@example.com" value="${(demande as any).cc || ''}">
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Envoyer',
      cancelButtonText: 'Annuler',
      confirmButtonColor: SWEETALERT_CONFIG.confirmButtonColor,
      cancelButtonColor: SWEETALERT_CONFIG.cancelButtonColor,
      customClass: SWEETALERT_CONFIG.customClass,
      didOpen: () => {
        const emailInput = document.getElementById('swal-email') as HTMLInputElement;
        emailInput?.focus();
      },
      preConfirm: () => {
        const email = (document.getElementById('swal-email') as HTMLInputElement)?.value;
        const cc = (document.getElementById('swal-cc') as HTMLInputElement)?.value;
        if (!email) {
          Swal.showValidationMessage('L\'adresse email est requise');
        }
        return { email, cc };
      }
    });

    if (formValues) {
      const { email, cc } = formValues;
      try {
        const loadingSwal = Swal.fire({
          title: 'Envoi en cours...',
          text: 'Veuillez patienter',
          icon: 'info',
          showConfirmButton: false,
          allowOutsideClick: false,
        });

        await emailService.sendEmail({
          to: email,
          subject: `Demande d'agrément : ${demande.libelle}`,
          html: `<h2>Demande d'agrément</h2><p><strong>Libellé :</strong> ${demande.libelle}</p><p><strong>Statut :</strong> ${demande.statut}</p>`,
          text: `Demande d'agrément : ${demande.libelle}`,
        });

        await Swal.close();

        await Swal.fire({
          title: 'Succès !',
          text: `Email envoyé à ${email}${cc ? ` (CC: ${cc})` : ''}`,
          icon: 'success',
          confirmButtonColor: SWEETALERT_CONFIG.successButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
      } catch (error: any) {
        await Swal.close();
        console.error('Erreur lors de l\'envoi de l\'email:', error);
        await Swal.fire({
          title: 'Erreur',
          text: `Erreur lors de l\'envoi de l\'email: ${error.message || 'Erreur inconnue'}`,
          icon: 'error',
          confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
      }
    }
  };

  const handleUpdateStatut = async () => {
    const { value: statut } = await Swal.fire({
      title: 'Mettre à jour le statut',
      input: 'select',
      inputOptions: {
        soumise: 'soumise',
        en_examen: 'En examen',
        approuvee: 'Approuvée',
        refusee: 'Refusée',
      },
      inputValue: demande.statut,
      showCancelButton: true,
      confirmButtonText: 'Mettre à jour',
      cancelButtonText: 'Annuler',
      confirmButtonColor: SWEETALERT_CONFIG.confirmButtonColor,
      cancelButtonColor: SWEETALERT_CONFIG.cancelButtonColor,
      customClass: SWEETALERT_CONFIG.customClass,
    });

    if (statut && statut !== demande.statut) {
      try {
        const { error } = await supabase
          .from('demandes_agrement')
          .update({ statut })
          .eq('id', demande.id);

        if (error) throw error;

        setDemande({ ...demande, statut });

        await Swal.fire({
          title: 'Succès !',
          text: 'Statut mis à jour',
          icon: 'success',
          confirmButtonColor: SWEETALERT_CONFIG.successButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
      } catch (error) {
        await Swal.fire({
          title: 'Erreur',
          text: 'Erreur lors de la mise à jour',
          icon: 'error',
          confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
      }
    }
  };

  const handleDownloadWord = async () => {
    try {
      const libelleParts = demande.libelle.split(' - ');
      const reference = libelleParts.length > 1 ? libelleParts[0] : '';
      const objet = libelleParts.length > 1 ? libelleParts.slice(1).join(' - ') : demande.libelle;

      const blob = await generateWordDocument({
        type: 'demande_agrement',
        numero: reference || '',
        objet: objet,
        contenu: demande.decision || '',
        destinataire: demande.destinataire || '',
      });

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Demande_Agrement_${demande.libelle}.docx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      await Swal.fire({
        title: 'Succès !',
        text: 'Le document Word a été téléchargé',
        icon: 'success',
        confirmButtonColor: SWEETALERT_CONFIG.successButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });
    } catch (error) {
      await Swal.fire({
        title: 'Erreur',
        text: 'Erreur lors du téléchargement',
        icon: 'error',
        confirmButtonColor: SWEETALERT_CONFIG.errorButtonColor,
        customClass: SWEETALERT_CONFIG.customClass,
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 flex items-center justify-center">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  if (!demande) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 flex items-center justify-center">
        <div className="text-slate-600">Demande non trouvée</div>
      </div>
    );
  }

  const badge = getStatutBadge(demande.statut);
  const Icon = badge.icon;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-6"
        >
          <Link href="/commercial/demandes-agrement">
            <button className="flex items-center gap-2 text-slate-600 hover:text-[#1D4ED8] transition-colors">
              <ArrowLeft className="w-5 h-5" />
              Retour aux demandes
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
              <h1 className="text-2xl font-bold text-slate-900">{demande.libelle}</h1>
              <p className="text-slate-600 mt-1">Demande d'agrément pour {demande.clients?.nom || 'Client inconnu'}</p>
            </div>
            <div className="flex gap-2">
              <Link href={`/commercial/demandes-agrement/${demande.id}/edit`}>
                <Button variant="outline">
                  <Edit className="w-4 h-4 mr-2" />
                  Modifier
                </Button>
              </Link>
              <Button variant="outline" onClick={handleUpdateStatut} className="text-amber-600 hover:text-amber-700">
                <Clock className="w-4 h-4 mr-2" />
                Statut
              </Button>
              <Button variant="outline" onClick={handleSendEmail} className="text-blue-600 hover:text-blue-700">
                <Mail className="w-4 h-4 mr-2" />
                Email
              </Button>
              <Button variant="outline" onClick={handleDownloadWord}>
                <FileDown className="w-4 h-4 mr-2" />
                Word
              </Button>
              <Button variant="outline" onClick={handlePrint}>
                <Printer className="w-4 h-4 mr-2" />
                Imprimer
              </Button>
              <Button variant="outline" onClick={handleDownloadPDF}>
                <Download className="w-4 h-4 mr-2" />
                PDF
              </Button>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-slate-600 mb-1">Client</p>
                <p className="font-semibold text-slate-900">{demande.clients?.nom || '-'}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-slate-600 mb-1">Pôle</p>
                <p className="font-semibold text-slate-900">{demande.pole}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-slate-600 mb-1">Date création</p>
                <p className="font-semibold text-slate-900">{new Date(demande.created_at).toLocaleDateString('fr-FR')}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-slate-600 mb-1">Statut</p>
                <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${badge.color}`}>
                  <Icon className="w-3 h-3" />
                  {badge.label}
                </span>
              </div>
            </div>

            <div className="mb-8">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Document de demande</h3>
              <div className="bg-white border-2 border-slate-200 rounded-xl p-8 font-serif max-w-3xl mx-auto">
                <div className="mb-4">
                  <p className="text-slate-600">Réf. : {demande.libelle.split(' - ')[0] || '-'}</p>
                </div>
                <div className="mb-8">
                  <p className="text-slate-600 font-semibold">Objet : {demande.libelle.split(' - ').slice(1).join(' - ') || demande.libelle}</p>
                </div>
                <div className="min-h-[300px] text-slate-700 whitespace-pre-line">
                  {demande.decision || '[Contenu de la demande]'}
                </div>
                <div className="mt-12 flex justify-end">
                  <div className="text-center">
                    <p className="text-slate-600">Fait à Thiès le {new Date(demande.created_at).toLocaleDateString('fr-FR')}</p>
                    <p className="text-slate-900 font-semibold mt-2">Le Directeur Général</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
