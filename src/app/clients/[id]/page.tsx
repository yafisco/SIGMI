'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Building2, MapPin, Mail, Phone, Calendar, TrendingUp, Users, FileText, MessageSquare, FolderKanban, Plus, Edit, Trash2, Clock, Mail as MailIcon, MessageSquare as MsgIcon, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useSingleData } from '@/hooks/useData';
import { clientsService } from '@/lib/services';
import { contactsService } from '@/lib/services';
import { opportunitiesService } from '@/lib/services';
import { projetsService } from '@/lib/services';
import { documentsService } from '@/lib/services';
import { interactionsService } from '@/lib/services';
import { Client, Contact, Opportunity, Projet, Document, Interaction } from '@/types';
import { PageHeader } from '@/components/PageHeader';
import { StatCard } from '@/components/AnimatedCard';
import { motion } from 'framer-motion';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import { useDelete } from '@/hooks/useDelete';
import { CLIENT_STATUT_COLORS, CLIENT_STATUT_LABELS } from '@/lib/constants';
import { SWEETALERT_CONFIG } from '@/lib/constants';
import Swal from 'sweetalert2';
import { errorMessage } from '@/lib/utils/errorHandler';

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: client, loading, error } = useSingleData<Client>({
    fetchFn: clientsService.getById,
    id: id,
  });

  const { data: contacts, loading: contactsLoading } = useSingleData<Contact[]>({
    fetchFn: () => contactsService.getByClient(id),
    id: id,
  });

  const { data: opportunities, loading: opportunitiesLoading } = useSingleData<Opportunity[]>({
    fetchFn: () => opportunitiesService.getByClient(id),
    id: id,
  });

  const { data: projets, loading: projetsLoading } = useSingleData<Projet[]>({
    fetchFn: () => projetsService.getByClient(id),
    id: id,
  });

  const { data: documents, loading: documentsLoading } = useSingleData<Document[]>({
    fetchFn: () => documentsService.getByClient(id),
    id: id,
  });

  const { data: interactions, loading: interactionsLoading } = useSingleData<Interaction[]>({
    fetchFn: () => interactionsService.getByClient(id),
    id: id,
  });

  const handleDelete = async (id: string, name: string) => {
    const result = await Swal.fire({
      title: 'Êtes-vous sûr ?',
      text: `Vous êtes sur le point de supprimer le client "${name}". Cette action est irréversible !`,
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
        await clientsService.delete(id);
        await Swal.fire({
          title: 'Supprimé !',
          text: 'Le client a été supprimé avec succès.',
          icon: 'success',
          confirmButtonColor: SWEETALERT_CONFIG.successButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
        router.push('/clients');
      } catch (err) {
        await Swal.fire({
          title: 'Erreur',
          text: errorMessage(err, 'Erreur lors de la suppression du client'),
          icon: 'error',
          confirmButtonColor: SWEETALERT_CONFIG.confirmButtonColor,
          customClass: SWEETALERT_CONFIG.customClass,
        });
      }
    }
  };

  const formatCA = (value: number) => {
    if (!value) return '0 FCFA';
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M FCFA`;
    }
    return `${(value / 1000).toFixed(0)}K FCFA`;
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
          <p className="text-slate-600 font-medium">Chargement du client...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <Building2 className="w-8 h-8 text-red-600" />
          </div>
          <p className="text-red-600 font-medium">{error}</p>
        </div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-600">Client non trouvé</p>
          <Link href="/clients">
            <Button className="mt-4">Retour à la liste</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <PageHeader
        title={client.nom}
        description="Vue détaillée du client"
        backHref="/clients"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Actions rapides */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex gap-4 mb-8"
        >
          <Link href={`/clients/${client.id}/edit`}>
            <Button variant="outline" className="border-blue-200 text-blue-600 hover:bg-blue-50">
              <Edit className="w-4 h-4 mr-2" />
              Modifier
            </Button>
          </Link>
          <Button
            variant="outline"
            className="border-red-200 text-red-600 hover:bg-red-50"
            onClick={() => handleDelete(client.id, client.nom)}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Supprimer
          </Button>
        </motion.div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Opportunités"
            value={(opportunities || []).length}
            icon={FolderKanban}
            color="text-blue-600"
            bgColor="bg-gradient-to-br from-blue-100 to-blue-200"
            delay={0}
          />
          <StatCard
            title="Projets"
            value={(projets || []).length}
            icon={Users}
            color="text-purple-600"
            bgColor="bg-gradient-to-br from-purple-100 to-purple-200"
            delay={0.1}
          />
          <StatCard
            title="Contacts"
            value={(contacts || []).length}
            icon={MessageSquare}
            color="text-green-600"
            bgColor="bg-gradient-to-br from-green-100 to-green-200"
            delay={0.2}
          />
          <StatCard
            title="Documents"
            value={(documents || []).length}
            icon={FileText}
            color="text-amber-600"
            bgColor="bg-gradient-to-br from-amber-100 to-amber-200"
            delay={0.3}
          />
        </div>

        {/* Informations du client */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="relative mb-8"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-slate-100 to-white rounded-2xl transform rotate-2" />
          <div className="relative bg-gradient-to-br from-white to-slate-50 rounded-2xl p-8 shadow-lg hover:shadow-2xl border border-slate-100 hover:border-blue-200 transition-all duration-500 overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-blue-100/50 to-transparent rounded-full blur-2xl" />
            <div className="flex items-start gap-6 mb-6 relative">
              {client.logo_url ? (
                <div className="w-20 h-20 bg-white rounded-2xl shadow-xl border border-slate-200 flex items-center justify-center flex-shrink-0 overflow-hidden">
                  <img src={client.logo_url} alt={`Logo ${client.nom}`} className="w-full h-full object-contain" />
                </div>
              ) : (
                <motion.div
                  whileHover={{ rotate: 360, scale: 1.1 }}
                  transition={{ duration: 0.6 }}
                  className="w-20 h-20 bg-gradient-to-br from-[#1D4ED8] to-[#2563EB] rounded-2xl flex items-center justify-center shadow-xl flex-shrink-0"
                >
                  <Building2 className="w-10 h-10 text-white" />
                </motion.div>
              )}
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  {client.civilite && (
                    <span className="text-lg font-semibold text-[#1D4ED8]">{client.civilite}</span>
                  )}
                  <h2 className="text-2xl font-bold text-slate-900">{client.nom}</h2>
                </div>
                {client.reference_client && (
                  <div className="text-sm text-slate-500 mb-2">Référence: {client.reference_client}</div>
                )}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`inline-flex px-3 py-1 text-sm font-medium rounded-full ${CLIENT_STATUT_COLORS[client.statut]}`}>
                    {CLIENT_STATUT_LABELS[client.statut]}
                  </span>
                  {client.poles && client.poles.length > 0 && client.poles.map((pole) => (
                    <span key={pole} className="inline-flex px-3 py-1 text-sm font-medium rounded-full bg-blue-100 text-blue-700">
                      {pole}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
              {client.email && (
                <div className="flex items-center gap-3 text-slate-700">
                  <Mail className="w-5 h-5 text-[#1D4ED8]" />
                  {client.email}
                </div>
              )}
              {client.telephone && (
                <div className="flex items-center gap-3 text-slate-700">
                  <Phone className="w-5 h-5 text-[#1D4ED8]" />
                  {client.telephone}
                </div>
              )}
              {client.ville && (
                <div className="flex items-center gap-3 text-slate-700">
                  <MapPin className="w-5 h-5 text-[#1D4ED8]" />
                  {client.ville}, {client.pays}
                </div>
              )}
              {client.secteur_activite && (
                <div className="flex items-center gap-3 text-slate-700">
                  <TrendingUp className="w-5 h-5 text-[#D4AF37]" />
                  {client.secteur_activite}
                </div>
              )}
              {client.chiffre_affaires_annuel && (
                <div className="flex items-center gap-3 text-slate-700">
                  <TrendingUp className="w-5 h-5 text-[#D4AF37]" />
                  CA: {formatCA(client.chiffre_affaires_annuel)}
                </div>
              )}
              {client.nombre_employes && (
                <div className="flex items-center gap-3 text-slate-700">
                  <Users className="w-5 h-5 text-[#D4AF37]" />
                  {client.nombre_employes} employés
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Sections liées */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Contacts */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="relative"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-green-100 to-white rounded-2xl transform rotate-1" />
            <div className="relative bg-gradient-to-br from-white to-green-50 rounded-2xl p-6 shadow-lg hover:shadow-2xl border border-slate-100 hover:border-green-200 transition-all duration-500 overflow-hidden">
              <div className="flex items-center justify-between mb-4 relative">
                <div className="flex items-center gap-3">
                  <MessageSquare className="w-6 h-6 text-green-600" />
                  <h3 className="text-lg font-bold text-slate-900">Contacts</h3>
                </div>
                <Link href={`/contacts/create?client_id=${id}`}>
                  <Button size="sm" className="bg-gradient-to-r from-[#D4AF37] to-[#B89B6E] text-[#1D4ED8] border-2 border-[#D4AF37]">
                    <Plus className="w-4 h-4 mr-1" />
                    Nouveau
                  </Button>
                </Link>
              </div>
              <div className="space-y-3 relative">
                {(contacts || []).length === 0 ? (
                  <div className="text-center py-8 text-slate-500 relative">
                    Aucun contact associé
                  </div>
                ) : (
                  contacts?.slice(0, 3).map((contact) => (
                    <Link key={contact.id} href={`/contacts/${contact.id}`}>
                      <div className="p-3 bg-white rounded-lg hover:bg-green-50 transition-colors cursor-pointer">
                        <div className="font-medium text-slate-900">{contact.prenom} {contact.nom}</div>
                        <div className="text-sm text-slate-600">{contact.email || contact.telephone || '-'}</div>
                      </div>
                    </Link>
                  ))
                )}
                {(contacts || []).length > 3 && (
                  <div className="text-center text-sm text-slate-500">
                    +{(contacts || []).length - 3} autres contacts
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {/* Opportunités */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="relative"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-blue-100 to-white rounded-2xl transform -rotate-1" />
            <div className="relative bg-gradient-to-br from-white to-blue-50 rounded-2xl p-6 shadow-lg hover:shadow-2xl border border-slate-100 hover:border-blue-200 transition-all duration-500 overflow-hidden">
              <div className="flex items-center justify-between mb-4 relative">
                <div className="flex items-center gap-3">
                  <FolderKanban className="w-6 h-6 text-blue-600" />
                  <h3 className="text-lg font-bold text-slate-900">Opportunités</h3>
                </div>
                <Link href={`/opportunites/create?client_id=${id}`}>
                  <Button size="sm" className="bg-gradient-to-r from-[#D4AF37] to-[#B89B6E] text-[#1D4ED8] border-2 border-[#D4AF37]">
                    <Plus className="w-4 h-4 mr-1" />
                    Nouvelle
                  </Button>
                </Link>
              </div>
              <div className="space-y-3 relative">
                {(opportunities || []).length === 0 ? (
                  <div className="text-center py-8 text-slate-500 relative">
                    Aucune opportunité associée
                  </div>
                ) : (
                  opportunities?.slice(0, 3).map((opp) => (
                    <Link key={opp.id} href={`/opportunites/${opp.id}`}>
                      <div className="p-3 bg-white rounded-lg hover:bg-blue-50 transition-colors cursor-pointer">
                        <div className="font-medium text-slate-900">{opp.name}</div>
                        <div className="text-sm text-slate-600">{(opp.amount / 1000000).toFixed(1)}M FCFA</div>
                      </div>
                    </Link>
                  ))
                )}
                {(opportunities || []).length > 3 && (
                  <div className="text-center text-sm text-slate-500">
                    +{(opportunities || []).length - 3} autres opportunités
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {/* Projets */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="relative"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-purple-100 to-white rounded-2xl transform rotate-1" />
            <div className="relative bg-gradient-to-br from-white to-purple-50 rounded-2xl p-6 shadow-lg hover:shadow-2xl border border-slate-100 hover:border-purple-200 transition-all duration-500 overflow-hidden">
              <div className="flex items-center justify-between mb-4 relative">
                <div className="flex items-center gap-3">
                  <Users className="w-6 h-6 text-purple-600" />
                  <h3 className="text-lg font-bold text-slate-900">Projets</h3>
                </div>
                <Link href={`/projets/create?client_id=${id}`}>
                  <Button size="sm" className="bg-gradient-to-r from-[#D4AF37] to-[#B89B6E] text-[#1D4ED8] border-2 border-[#D4AF37]">
                    <Plus className="w-4 h-4 mr-1" />
                    Nouveau
                  </Button>
                </Link>
              </div>
              <div className="space-y-3 relative">
                {(projets || []).length === 0 ? (
                  <div className="text-center py-8 text-slate-500 relative">
                    Aucun projet associé
                  </div>
                ) : (
                  projets?.slice(0, 3).map((projet) => (
                    <Link key={projet.id} href={`/projets/${projet.id}`}>
                      <div className="p-3 bg-white rounded-lg hover:bg-purple-50 transition-colors cursor-pointer">
                        <div className="font-medium text-slate-900">{projet.nom}</div>
                        <div className="text-sm text-slate-600">{projet.statut}</div>
                      </div>
                    </Link>
                  ))
                )}
                {(projets || []).length > 3 && (
                  <div className="text-center text-sm text-slate-500">
                    +{(projets || []).length - 3} autres projets
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {/* Documents */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="relative"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-amber-100 to-white rounded-2xl transform -rotate-1" />
            <div className="relative bg-gradient-to-br from-white to-amber-50 rounded-2xl p-6 shadow-lg hover:shadow-2xl border border-slate-100 hover:border-amber-200 transition-all duration-500 overflow-hidden">
              <div className="flex items-center justify-between mb-4 relative">
                <div className="flex items-center gap-3">
                  <FileText className="w-6 h-6 text-amber-600" />
                  <h3 className="text-lg font-bold text-slate-900">Documents</h3>
                </div>
                <Link href={`/documents/create?client_id=${id}`}>
                  <Button size="sm" className="bg-gradient-to-r from-[#D4AF37] to-[#B89B6E] text-[#1D4ED8] border-2 border-[#D4AF37]">
                    <Plus className="w-4 h-4 mr-1" />
                    Nouveau
                  </Button>
                </Link>
              </div>
              <div className="space-y-3 relative">
                {(documents || []).length === 0 ? (
                  <div className="text-center py-8 text-slate-500 relative">
                    Aucun document associé
                  </div>
                ) : (
                  documents?.slice(0, 3).map((doc) => (
                    <Link key={doc.id} href={`/documents/${doc.id}`}>
                      <div className="p-3 bg-white rounded-lg hover:bg-amber-50 transition-colors cursor-pointer">
                        <div className="font-medium text-slate-900">{doc.nom}</div>
                        <div className="text-sm text-slate-600">{doc.type}</div>
                      </div>
                    </Link>
                  ))
                )}
                {(documents || []).length > 3 && (
                  <div className="text-center text-sm text-slate-500">
                    +{(documents || []).length - 3} autres documents
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Chronologie des interactions */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="relative mt-8"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-slate-100 to-white rounded-2xl transform rotate-1" />
          <div className="relative bg-gradient-to-br from-white to-slate-50 rounded-2xl p-6 shadow-lg hover:shadow-2xl border border-slate-100 hover:border-blue-200 transition-all duration-500 overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-blue-100/50 to-transparent rounded-full blur-2xl" />
            <div className="flex items-center justify-between mb-6 relative">
              <div className="flex items-center gap-3">
                <Calendar className="w-6 h-6 text-blue-600" />
                <h3 className="text-lg font-bold text-slate-900">Chronologie des interactions</h3>
              </div>
              <Link href={`/commercial/interactions/create?client_id=${id}`}>
                <Button size="sm" className="bg-gradient-to-r from-[#D4AF37] to-[#B89B6E] text-[#1D4ED8] border-2 border-[#D4AF37]">
                  <Plus className="w-4 h-4 mr-1" />
                  Nouvelle
                </Button>
              </Link>
            </div>
            <div className="relative">
              {(interactions || []).length === 0 ? (
                <div className="text-center py-12 text-slate-500 relative">
                  <div className="inline-block w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                    <Calendar className="w-8 h-8 text-blue-600" />
                  </div>
                  <p>Aucune interaction enregistrée</p>
                </div>
              ) : (
                <InteractionTimeline interactions={interactions || []} />
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function InteractionTimeline({ interactions }: { interactions: Interaction[] }) {
  const typeIcons: Record<string, LucideIcon> = {
    email: MailIcon,
    appel: Phone,
    réunion: MsgIcon,
    visite: Calendar,
    autre: Clock,
  };

  const typeColors: Record<string, string> = {
    email: 'bg-blue-100 text-blue-700',
    appel: 'bg-green-100 text-green-700',
    réunion: 'bg-purple-100 text-purple-700',
    visite: 'bg-amber-100 text-amber-700',
    autre: 'bg-slate-100 text-slate-700',
  };

  // Group by date
  const grouped = interactions.reduce((acc, interaction) => {
    const date = new Date(interaction.interaction_date || interaction.created_at).toLocaleDateString('fr-FR');
    if (!acc[date]) acc[date] = [];
    acc[date].push(interaction);
    return acc;
  }, {} as Record<string, Interaction[]>);

  const sortedDates = Object.keys(grouped).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  return (
    <div className="space-y-6">
      {sortedDates.map((date) => (
        <div key={date}>
          <h4 className="text-sm font-semibold text-slate-500 mb-3 pl-4">{date}</h4>
          <div className="space-y-3 pl-4 border-l-2 border-slate-200">
            {grouped[date].map((interaction) => {
              const Icon = typeIcons[interaction.type] || Clock;
              return (
                <div key={interaction.id} className="relative pl-6">
                  <div className="absolute left-[-5px] top-1 w-2 h-2 rounded-full bg-blue-500" />
                  <div className="p-4 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${typeColors[interaction.type]}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-slate-900">{interaction.title}</div>
                        {interaction.description && (
                          <div className="text-sm text-slate-600 mt-1 line-clamp-2">{interaction.description}</div>
                        )}
                        <div className="text-xs text-slate-500 mt-2">
                          {interaction.created_by_nom || '-'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
