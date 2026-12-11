import type { ContactEmail, CreateContactEmailInput } from '@/types';

/**
 * Import / export CSV de la base de contacts e-mails.
 *
 * - Séparateur « ; » à l'export (Excel en français l'ouvre directement en colonnes).
 * - BOM UTF-8 à l'export (sinon Excel affiche « TÃ©lÃ©phone » au lieu de « Téléphone »).
 * - À l'import : « ; » ou « , » détecté automatiquement, guillemets, retours Windows (\r\n),
 *   en-têtes tolérants (majuscules, accents, ordre des colonnes libre).
 */

export const CSV_COLUMNS = [
  { key: 'nom_entreprise', label: 'Nom entreprise' },
  { key: 'email', label: 'Email' },
  { key: 'telephone', label: 'Téléphone' },
  { key: 'adresse', label: 'Adresse' },
  { key: 'secteur', label: 'Secteur' },
  { key: 'date', label: 'Date ajout' },
] as const;

type ColumnKey = (typeof CSV_COLUMNS)[number]['key'];

const SEPARATOR = ';';
const BOM = '﻿';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Variantes d'en-têtes acceptées à l'import (après normalisation). */
const HEADER_ALIASES: Record<string, ColumnKey> = {
  nomentreprise: 'nom_entreprise', entreprise: 'nom_entreprise', societe: 'nom_entreprise', nom: 'nom_entreprise', raisonsociale: 'nom_entreprise',
  email: 'email', mail: 'email', courriel: 'email', adresseemail: 'email',
  telephone: 'telephone', tel: 'telephone', phone: 'telephone', contact: 'telephone',
  adresse: 'adresse', ville: 'adresse',
  secteur: 'secteur', secteuractivite: 'secteur', activite: 'secteur',
  date: 'date', dateajout: 'date',
};

function normalizeHeader(h: string) {
  return h
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // enlève les accents
    .replace(/[^a-z]/g, '');           // enlève espaces, _, -, '
}

/* ------------------------------------------------------------------ */
/* EXPORT                                                              */
/* ------------------------------------------------------------------ */

function escapeCell(value: string | null | undefined) {
  const v = (value ?? '').toString();
  // On entoure de guillemets si la cellule contient le séparateur, un guillemet ou un retour à la ligne
  if (/[";\n\r,]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

export function contactsToCsv(contacts: Pick<ContactEmail, ColumnKey>[]) {
  const header = CSV_COLUMNS.map((c) => c.label).join(SEPARATOR);
  const rows = contacts.map((c) => CSV_COLUMNS.map((col) => escapeCell(c[col.key])).join(SEPARATOR));
  return BOM + [header, ...rows].join('\r\n');
}

export function downloadCsv(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url); // libère la mémoire
}

/** Modèle vide (avec 2 lignes d'exemple) à donner aux commerciaux. */
export function buildTemplateCsv() {
  return contactsToCsv([
    { nom_entreprise: 'BCEAO', email: 'contact@bceao.int', telephone: '+221 33 889 45 45', adresse: 'Avenue Abdoulaye Fadiga, Dakar', secteur: 'Banque', date: '' },
    { nom_entreprise: 'Exemple SARL', email: 'direction@exemple.sn', telephone: '77 000 00 00', adresse: 'Thiès', secteur: 'Agrobusiness', date: '' },
  ]);
}

/* ------------------------------------------------------------------ */
/* IMPORT                                                              */
/* ------------------------------------------------------------------ */

/** Découpe un CSV en lignes/cellules en respectant les guillemets.
 *  Chaque ligne garde son numéro dans le fichier (1 = en-tête), même s'il y a des lignes vides. */
export function parseCsv(text: string, separator: string): { cells: string[]; line: number }[] {
  const rows: { cells: string[]; line: number }[] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  let line = 1;        // ligne courante du fichier
  let rowStart = 1;    // ligne où commence l'enregistrement en cours

  const pushRow = () => {
    row.push(cell);
    if (row.some((c) => c.trim() !== '')) rows.push({ cells: row, line: rowStart });  // ignore les lignes vides
    row = []; cell = '';
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }   // "" = un guillemet
      else if (ch === '"') inQuotes = false;
      else { if (ch === '\n') line++; cell += ch; }
    } else if (ch === '"') inQuotes = true;
    else if (ch === separator) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;                    // \r\n Windows
      pushRow();
      line++; rowStart = line;
    } else cell += ch;
  }
  if (cell !== '' || row.length) pushRow();
  return rows;
}

function detectSeparator(firstLine: string) {
  const semi = (firstLine.match(/;/g) || []).length;
  const comma = (firstLine.match(/,/g) || []).length;
  return semi >= comma ? ';' : ',';
}

export interface ImportRejet {
  ligne: number;   // numéro de ligne dans le fichier (en-tête = ligne 1)
  raison: string;
}

export interface ImportResult {
  valides: CreateContactEmailInput[];
  rejets: ImportRejet[];
}

/**
 * Transforme le texte d'un fichier CSV en contacts prêts à insérer.
 * `existingEmails` : les e-mails déjà en base, pour éviter les doublons.
 */
export function parseContactsCsv(text: string, existingEmails: string[] = []): ImportResult {
  const clean = text.replace(/^﻿/, '');
  const firstLine = clean.split(/\r?\n/)[0] ?? '';
  const rows = parseCsv(clean, detectSeparator(firstLine));
  if (rows.length < 2) return { valides: [], rejets: [{ ligne: 1, raison: 'Fichier vide ou sans ligne de données' }] };

  // Associe chaque colonne du fichier à un champ connu
  const mapping = rows[0].cells.map((h) => HEADER_ALIASES[normalizeHeader(h)] ?? null);
  if (!mapping.includes('nom_entreprise') || !mapping.includes('email')) {
    return { valides: [], rejets: [{ ligne: 1, raison: 'En-têtes « Nom entreprise » et « Email » introuvables. Utilisez le modèle CSV.' }] };
  }

  const dejaVus = new Set(existingEmails.map((e) => e.toLowerCase()));
  const valides: CreateContactEmailInput[] = [];
  const rejets: ImportRejet[] = [];

  rows.slice(1).forEach(({ cells, line: ligne }) => {
    const record: Partial<Record<ColumnKey, string>> = {};
    mapping.forEach((key, col) => {
      if (key && key !== 'date') record[key] = (cells[col] ?? '').trim();   // la date d'ajout est gérée par la base
    });

    const email = (record.email ?? '').toLowerCase();
    if (!record.nom_entreprise) return rejets.push({ ligne, raison: 'Nom entreprise manquant' });
    if (!EMAIL_REGEX.test(email)) return rejets.push({ ligne, raison: `E-mail invalide : « ${record.email ?? ''} »` });
    if (dejaVus.has(email)) return rejets.push({ ligne, raison: `Doublon : ${email}` });

    dejaVus.add(email);
    valides.push({
      nom_entreprise: record.nom_entreprise,
      email,
      telephone: record.telephone || undefined,
      adresse: record.adresse || undefined,
      secteur: record.secteur || undefined,
    });
  });

  return { valides, rejets };
}
