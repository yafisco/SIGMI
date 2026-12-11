'use client';

import { useMemo, useRef, useState } from 'react';
import {
  Users, Upload, Download, Search, Trash2, Pencil, Mail, Phone, MapPin,
  Building2, Plus, FileSpreadsheet, CalendarPlus, X,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/PageHeader';
import { useContactsEmail } from '@/lib/api/useContactsEmail';
import { SWEETALERT_CONFIG } from '@/lib/constants';
import {
  buildTemplateCsv, contactsToCsv, downloadCsv, parseContactsCsv,
} from '@/lib/csv/contactsEmailCsv';
import type { ContactEmail, CreateContactEmailInput } from '@/types';

/* ------------------------------------------------------------------ */
/* Utilitaires d'affichage                                             */
/* ------------------------------------------------------------------ */

const formatDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const initiales = (nom: string) =>
  nom.split(/\s+/).filter(Boolean).slice(0, 2).map((m) => m[0]).join('').toUpperCase();

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

const aujourdhui = () => new Date().toISOString().slice(0, 10);

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function ContactsEmailPage() {
  const { contacts, createContact, updateContact, deleteContact, importContacts } = useContactsEmail();
  const [recherche, setRecherche] = useState('');
  const [secteurFiltre, setSecteurFiltre] = useState('');
  const [modal, setModal] = useState<{ open: boolean; contact: ContactEmail | null }>({ open: false, contact: null });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const liste = contacts.data ?? [];

  /* Statistiques ---------------------------------------------------- */
  const stats = useMemo(() => {
    const now = new Date();
    const ceMois = liste.filter((c) => {
      const d = new Date(c.created_at ?? c.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
    const secteurs = Array.from(new Set(liste.map((c) => c.secteur?.trim()).filter(Boolean) as string[])).sort();
    return { total: liste.length, ceMois, secteurs };
  }, [liste]);

  /* Filtrage -------------------------------------------------------- */
  const filtres = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return liste.filter((c) => {
      const okSecteur = !secteurFiltre || c.secteur === secteurFiltre;
      const okTexte = !q || [c.nom_entreprise, c.email, c.secteur, c.telephone, c.adresse]
        .some((v) => v?.toLowerCase().includes(q));
      return okSecteur && okTexte;
    });
  }, [liste, recherche, secteurFiltre]);

  /* Actions --------------------------------------------------------- */
  const alerte = (title: string, text: string, icon: 'success' | 'error' | 'warning' | 'info') =>
    Swal.fire({
      title, text, icon,
      confirmButtonColor: icon === 'success' ? SWEETALERT_CONFIG.successButtonColor : SWEETALERT_CONFIG.confirmButtonColor,
      customClass: SWEETALERT_CONFIG.customClass,
    });

  const handleDelete = async (c: ContactEmail) => {
    const r = await Swal.fire({
      title: 'Supprimer ce contact ?',
      text: `${c.nom_entreprise} (${c.email}) sera définitivement supprimé.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: SWEETALERT_CONFIG.confirmButtonColor,
      cancelButtonColor: SWEETALERT_CONFIG.cancelButtonColor,
      confirmButtonText: 'Oui, supprimer',
      cancelButtonText: 'Annuler',
      customClass: SWEETALERT_CONFIG.customClass,
    });
    if (!r.isConfirmed) return;
    try {
      await deleteContact.mutateAsync(c.id);
      await alerte('Supprimé', 'Le contact a été supprimé.', 'success');
    } catch {
      await alerte('Erreur', 'Impossible de supprimer le contact.', 'error');
    }
  };

  const handleSave = async (data: CreateContactEmailInput) => {
    const emailNormalise = data.email.trim().toLowerCase();
    const doublon = liste.find((c) => c.email.toLowerCase() === emailNormalise && c.id !== modal.contact?.id);
    if (doublon) {
      await alerte('Doublon', `L'e-mail ${emailNormalise} existe déjà (${doublon.nom_entreprise}).`, 'warning');
      return;
    }
    try {
      if (modal.contact) await updateContact.mutateAsync({ id: modal.contact.id, ...data, email: emailNormalise });
      else await createContact.mutateAsync({ ...data, email: emailNormalise, date: aujourdhui() });
      setModal({ open: false, contact: null });
      await alerte('Enregistré', modal.contact ? 'Contact modifié.' : 'Contact ajouté.', 'success');
    } catch {
      await alerte('Erreur', "Impossible d'enregistrer le contact.", 'error');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permet de réimporter le même fichier
    if (!file) return;

    const texte = await file.text();
    const { valides, rejets } = parseContactsCsv(texte, liste.map((c) => c.email));

    const rejetsHtml = rejets.length
      ? `<div style="text-align:left;max-height:180px;overflow:auto;font-size:13px;margin-top:8px">
           <b>${rejets.length} ligne(s) ignorée(s) :</b>
           <ul style="margin:6px 0 0 18px">${rejets.slice(0, 50)
             .map((r) => `<li>Ligne ${r.ligne} : ${escapeHtml(r.raison)}</li>`).join('')}</ul></div>`
      : '';

    if (valides.length === 0) {
      await Swal.fire({ title: 'Aucun contact importé', html: rejetsHtml || 'Le fichier est vide.', icon: 'warning',
        confirmButtonColor: SWEETALERT_CONFIG.confirmButtonColor, customClass: SWEETALERT_CONFIG.customClass });
      return;
    }

    const ok = await Swal.fire({
      title: `Importer ${valides.length} contact(s) ?`, html: rejetsHtml, icon: 'question', showCancelButton: true,
      confirmButtonText: 'Importer', cancelButtonText: 'Annuler',
      confirmButtonColor: SWEETALERT_CONFIG.successButtonColor, cancelButtonColor: SWEETALERT_CONFIG.cancelButtonColor,
      customClass: SWEETALERT_CONFIG.customClass,
    });
    if (!ok.isConfirmed) return;

    try {
      await importContacts.mutateAsync(valides.map((c) => ({ ...c, date: aujourdhui() })));
      await alerte('Import réussi', `${valides.length} contact(s) importé(s).`, 'success');
    } catch {
      await alerte('Erreur', "L'import a échoué. Aucun contact n'a été ajouté.", 'error');
    }
  };

  const handleExport = () => {
    if (filtres.length === 0) return alerte('Rien à exporter', 'Aucun contact dans la liste affichée.', 'info');
    downloadCsv(contactsToCsv(filtres), `contacts_email_${aujourdhui()}.csv`);
  };

  /* Rendu ------------------------------------------------------------ */
  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader
        title="Base de contacts e-mails"
        description="Gérez votre base de contacts pour les campagnes d'e-mailing"
        backHref="/commercial"
        extraAction={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => downloadCsv(buildTemplateCsv(), 'modele_contacts_email.csv')}
              className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white">
              <FileSpreadsheet className="mr-2 h-4 w-4" /> Modèle CSV
            </Button>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={importContacts.isPending}
              className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white">
              <Upload className="mr-2 h-4 w-4" /> {importContacts.isPending ? 'Import…' : 'Importer'}
            </Button>
            <input ref={fileInputRef} type="file" accept=".csv,text/csv" onChange={handleImport} className="hidden" />
            <Button variant="outline" onClick={handleExport}
              className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white">
              <Download className="mr-2 h-4 w-4" /> Exporter
            </Button>
            <Button onClick={() => setModal({ open: true, contact: null })}
              className="border-2 border-[#D4AF37] bg-[#D4AF37] font-semibold text-[#0F172A] hover:bg-[#c9a332]">
              <Plus className="mr-2 h-4 w-4" /> Nouveau contact
            </Button>
          </div>
        }
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* Statistiques */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total contacts" value={stats.total} icon={<Users className="h-5 w-5" />} tone="blue" />
          <StatCard label="Ajoutés ce mois" value={stats.ceMois} icon={<CalendarPlus className="h-5 w-5" />} tone="green" />
          <StatCard label="Secteurs représentés" value={stats.secteurs.length} icon={<Building2 className="h-5 w-5" />} tone="amber" />
        </section>

        {/* Barre d'outils */}
        <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Rechercher une entreprise, un e-mail, un téléphone…"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
          <select
            value={secteurFiltre}
            onChange={(e) => setSecteurFiltre(e.target.value)}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#1D4ED8] md:w-56"
          >
            <option value="">Tous les secteurs</option>
            {stats.secteurs.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <p className="whitespace-nowrap text-sm text-slate-500">
            {filtres.length} / {stats.total} contact{stats.total > 1 ? 's' : ''}
          </p>
        </section>

        {/* Liste */}
        {contacts.isLoading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-16 text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-[#D4AF37] border-t-transparent" />
            <p className="text-sm text-slate-500">Chargement des contacts…</p>
          </div>
        ) : contacts.isError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            Impossible de charger les contacts. Vérifiez votre connexion et vos droits d'accès.
          </div>
        ) : filtres.length === 0 ? (
          <EmptyState
            filtreActif={!!recherche || !!secteurFiltre}
            onNouveau={() => setModal({ open: true, contact: null })}
            onModele={() => downloadCsv(buildTemplateCsv(), 'modele_contacts_email.csv')}
          />
        ) : (
          <>
            {/* Tableau (écrans moyens et grands) */}
            <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:block">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Entreprise</th>
                    <th className="px-4 py-3">E-mail</th>
                    <th className="px-4 py-3">Téléphone</th>
                    <th className="px-4 py-3">Adresse</th>
                    <th className="px-4 py-3">Ajouté le</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtres.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar nom={c.nom_entreprise} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">{c.nom_entreprise}</p>
                            <SecteurBadge secteur={c.secteur} />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <a href={`mailto:${c.email}`} className="text-[#1D4ED8] hover:underline">{c.email}</a>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{c.telephone || '—'}</td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-slate-600" title={c.adresse}>{c.adresse || '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(c.date || c.created_at)}</td>
                      <td className="px-4 py-3">
                        <RowActions onEdit={() => setModal({ open: true, contact: c })} onDelete={() => handleDelete(c)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Cartes (mobile) */}
            <div className="grid gap-3 md:hidden">
              {filtres.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-start gap-3">
                    <Avatar nom={c.nom_entreprise} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-900">{c.nom_entreprise}</p>
                      <SecteurBadge secteur={c.secteur} />
                    </div>
                    <RowActions onEdit={() => setModal({ open: true, contact: c })} onDelete={() => handleDelete(c)} />
                  </div>
                  <div className="mt-3 space-y-1.5 text-sm text-slate-600">
                    <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-slate-400" />
                      <a href={`mailto:${c.email}`} className="truncate text-[#1D4ED8]">{c.email}</a></p>
                    {c.telephone && <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-slate-400" />{c.telephone}</p>}
                    {c.adresse && <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-slate-400" />{c.adresse}</p>}
                    <p className="flex items-center gap-2"><CalendarPlus className="h-4 w-4 text-slate-400" />{formatDate(c.date || c.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      {modal.open && (
        <ContactModal
          contact={modal.contact}
          secteurs={stats.secteurs}
          enCours={createContact.isPending || updateContact.isPending}
          onClose={() => setModal({ open: false, contact: null })}
          onSubmit={handleSave}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Petits composants                                                   */
/* ------------------------------------------------------------------ */

const TONES = {
  blue: 'bg-blue-50 text-blue-700',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
} as const;

function StatCard({ label, value, icon, tone }: { label: string; value: number; icon: React.ReactNode; tone: keyof typeof TONES }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-1 text-3xl font-bold text-slate-900">{value}</p>
      </div>
      <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${TONES[tone]}`}>{icon}</div>
    </div>
  );
}

function Avatar({ nom }: { nom: string }) {
  return (
    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#1D4ED8] text-sm font-bold text-white">
      {initiales(nom) || <Building2 className="h-5 w-5" />}
    </div>
  );
}

function SecteurBadge({ secteur }: { secteur?: string }) {
  return secteur
    ? <span className="mt-0.5 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{secteur}</span>
    : <span className="mt-0.5 inline-block text-xs italic text-slate-400">Secteur non renseigné</span>;
}

function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex justify-end gap-1">
      <button onClick={onEdit} title="Modifier" aria-label="Modifier"
        className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-[#1D4ED8]">
        <Pencil className="h-4 w-4" />
      </button>
      <button onClick={onDelete} title="Supprimer" aria-label="Supprimer"
        className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600">
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

function EmptyState({ filtreActif, onNouveau, onModele }: { filtreActif: boolean; onNouveau: () => void; onModele: () => void }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50">
        <Users className="h-6 w-6 text-[#1D4ED8]" />
      </div>
      {filtreActif ? (
        <p className="text-slate-600">Aucun contact ne correspond à votre recherche.</p>
      ) : (
        <>
          <p className="font-semibold text-slate-900">Votre base de contacts est vide</p>
          <p className="mt-1 text-sm text-slate-500">Ajoutez un contact ou importez un fichier CSV à partir du modèle.</p>
          <div className="mt-5 flex justify-center gap-2">
            <Button onClick={onNouveau} className="bg-[#1D4ED8] hover:bg-[#1E40AF]"><Plus className="mr-2 h-4 w-4" />Nouveau contact</Button>
            <Button variant="outline" onClick={onModele}><FileSpreadsheet className="mr-2 h-4 w-4" />Télécharger le modèle</Button>
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Modale création / modification                                      */
/* ------------------------------------------------------------------ */

function ContactModal({
  contact, secteurs, enCours, onClose, onSubmit,
}: {
  contact: ContactEmail | null;
  secteurs: string[];
  enCours: boolean;
  onClose: () => void;
  onSubmit: (data: CreateContactEmailInput) => void;
}) {
  const [form, setForm] = useState({
    nom_entreprise: contact?.nom_entreprise ?? '',
    email: contact?.email ?? '',
    telephone: contact?.telephone ?? '',
    adresse: contact?.adresse ?? '',
    secteur: contact?.secteur ?? '',
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      nom_entreprise: form.nom_entreprise.trim(),
      email: form.email.trim(),
      telephone: form.telephone.trim() || undefined,
      adresse: form.adresse.trim() || undefined,
      secteur: form.secteur.trim() || undefined,
    });
  };

  const input = 'h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">{contact ? 'Modifier le contact' : 'Nouveau contact'}</h2>
          <button onClick={onClose} aria-label="Fermer" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        <form onSubmit={submit} className="space-y-4 px-6 py-5">
          <Field label="Nom de l'entreprise" required>
            <input required autoFocus value={form.nom_entreprise} onChange={set('nom_entreprise')} className={input} />
          </Field>
          <Field label="E-mail" required>
            <input required type="email" value={form.email} onChange={set('email')} className={input} placeholder="contact@entreprise.sn" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Téléphone">
              <input type="tel" value={form.telephone} onChange={set('telephone')} className={input} placeholder="77 000 00 00" />
            </Field>
            <Field label="Secteur">
              <input list="secteurs-connus" value={form.secteur} onChange={set('secteur')} className={input} placeholder="Banque, BTP…" />
              <datalist id="secteurs-connus">{secteurs.map((s) => <option key={s} value={s} />)}</datalist>
            </Field>
          </div>
          <Field label="Adresse">
            <input value={form.adresse} onChange={set('adresse')} className={input} placeholder="Ville, quartier" />
          </Field>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
            <Button type="submit" disabled={enCours} className="bg-[#1D4ED8] hover:bg-[#1E40AF]">
              {enCours ? 'Enregistrement…' : contact ? 'Enregistrer' : 'Ajouter'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}
