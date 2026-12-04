import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { supabase } from '@/lib/supabase';

// Configuration des templates PDF
export interface PDFTemplate {
  path: string;
  orientation: 'portrait' | 'landscape';
  marges: {
    haut: number;
    bas: number;
    gauche: number;
    droite: number;
  };
}

export const PDF_TEMPLATES: Record<string, PDFTemplate> = {
  portrait: {
    path: 'pdf/template_lettre_groupmi.png',
    orientation: 'portrait',
    marges: { haut: 50, bas: 30, gauche: 20, droite: 20 },
  },
  paysage: {
    path: 'pdf/template_paysage_groupmi.png',
    orientation: 'landscape',
    marges: { haut: 42, bas: 25, gauche: 15, droite: 15 },
  },
  madina: {
    path: 'pdf/fond_facture_madina_infotech.jpeg',
    orientation: 'portrait',
    marges: { haut: 55, bas: 45, gauche: 18, droite: 18 },
  },
  facture_groupmi: {
    path: 'pdf/fond_facture_groupmi.png',
    orientation: 'portrait',
    marges: { haut: 50, bas: 35, gauche: 15, droite: 15 },
  },
};

// Cache des images de fond
const imageCache = new Map<string, string>();

/**
 * Charger une image de fond depuis Supabase Storage
 */
async function loadTemplateImage(path: string): Promise<string | null> {
  // Vérifier le cache
  if (imageCache.has(path)) {
    return imageCache.get(path)!;
  }

  try {
    // Essayer d'abord avec l'URL signée (fonctionne même si bucket privé)
    const { data: signedUrlData, error: signedError } = await supabase.storage
      .from('templates')
      .createSignedUrl(path, 3600);

    if (signedError) {
      console.warn('Erreur URL signée, essai URL publique:', signedError);
      // Fallback : essayer URL publique
      const { data: publicUrlData } = supabase.storage
        .from('templates')
        .getPublicUrl(path);

      console.log('Chargement template depuis URL publique:', publicUrlData.publicUrl);
      const response = await fetch(publicUrlData.publicUrl);
      if (!response.ok) {
        console.warn(`HTTP ${response.status} pour ${path}, fallback activé`);
        return null;
      }
      const blob = await response.blob();

      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      imageCache.set(path, base64);
      console.log('Template chargé avec succès (URL publique):', path);
      return base64;
    }

    console.log('Chargement template depuis URL signée:', signedUrlData.signedUrl);
    const response = await fetch(signedUrlData.signedUrl);
    if (!response.ok) {
      console.warn(`HTTP ${response.status} pour ${path}, fallback activé`);
      return null;
    }
    const blob = await response.blob();

    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

    imageCache.set(path, base64);
    console.log('Template chargé avec succès (URL signée):', path);
    return base64;
  } catch (error) {
    console.warn(`Erreur lors du chargement du template ${path}, fallback activé:`, error);
    return null;
  }
}

/**
 * Ajouter l'en-tête et footer fallback (ancien template)
 */
function addFallbackHeaderFooter(doc: jsPDF): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Logo fallback
  doc.setFontSize(24);
  doc.setTextColor(29, 78, 216);
  doc.text('MI', 15, 35);

  // Texte des pôles
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.text('Ingénierie Informatique, Génie Civil & BTP,', 60, 25);
  doc.text('Transition Energétique, Trading International,', 60, 35);

  // Ligne de séparation
  doc.setDrawColor(212, 175, 55);
  doc.setLineWidth(0.5);
  doc.line(15, 60, pageWidth - 15, 60);

  // Footer - affiché uniquement sur la première page quand pas d'image de fond
  doc.setFontSize(7);
  doc.setTextColor(100, 100, 100);
  let footerY = pageHeight - 25;
  doc.text('Holding GROUP MI', 15, footerY);
  footerY += 4;
  doc.text('Dixième RIAOM, Derrière la Manufacture, Thiès, Sénégal', 15, footerY);
  footerY += 4;
  doc.text('RC : SN DKR 2026-B-16607', 15, footerY);
  footerY += 4;
  doc.text('NINEA : 013042817 2V2', 15, footerY);
  footerY += 4;
  doc.text('Tel : 77 450 20 32', 15, footerY);
  footerY += 4;
  doc.text('Email : info@madinainfotech.com', 15, footerY);
}

/**
 * Créer un document PDF avec un template de fond
 */
export async function createPDFWithTemplate(
  templateKey: string,
  options: {
    title?: string;
    date?: string;
    orientation?: 'portrait' | 'landscape';
  } = {}
): Promise<jsPDF> {
  const template = PDF_TEMPLATES[templateKey];
  if (!template) {
    throw new Error(`Template "${templateKey}" non trouvé`);
  }

  const orientation = options.orientation || template.orientation;
  const doc = new jsPDF(orientation === 'landscape' ? 'l' : 'p', 'mm', 'a4');

  // Charger l'image de fond
  const base64Image = await loadTemplateImage(template.path);

  if (base64Image) {
    // Dessiner l'image de fond en pleine page
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.addImage(base64Image, 'PNG', 0, 0, pageWidth, pageHeight);
  } else {
    // Fallback : utiliser l'ancien template avec en-tête/footer dessinés en code
    addFallbackHeaderFooter(doc);
  }

  return doc;
}

/**
 * Ajouter un titre centré sur le document
 */
export function addCenteredTitle(
  doc: jsPDF,
  title: string,
  yPos: number,
  fontSize: number = 18
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFontSize(fontSize);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  const titleWidth = doc.getTextWidth(title);
  doc.text(title.toUpperCase(), (pageWidth - titleWidth) / 2, yPos);
  return yPos + fontSize + 5;
}

/**
 * Ajouter les métadonnées (date, total, filtres)
 */
export function addMetadata(
  doc: jsPDF,
  yPos: number,
  metadata: {
    date?: string;
    total?: string;
    filters?: string[];
  },
  margin: number = 15
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  if (metadata.date) {
    doc.text(`Date : ${metadata.date}`, margin, yPos);
  }

  if (metadata.total) {
    doc.text(`Total : ${metadata.total}`, pageWidth - margin - 20, yPos, { align: 'right' });
  }

  if (metadata.filters && metadata.filters.length > 0) {
    yPos += 6;
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text(`Filtres : ${metadata.filters.join(', ')}`, margin, yPos);
  }

  return yPos + 12;
}

/**
 * Ajouter la pagination (Page X / Y)
 */
export function addPagination(
  doc: jsPDF,
  pageNumber: number,
  totalPages: number,
  template: PDFTemplate
): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = template.marges.droite;

  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text(`Page ${pageNumber} / ${totalPages}`, pageWidth - margin - 20, pageHeight - template.marges.bas - 5, {
    align: 'right',
  });
}

/**
 * Configurer un tableau avec le style standard SIGMI
 */
export function getStandardTableConfig(options: {
  startY: number;
  head: string[][];
  body: any[][];
  margin?: { top: number; left: number; right: number; bottom: number };
  columnStyles?: Record<number, any>;
}) {
  return {
    startY: options.startY,
    head: options.head,
    body: options.body,
    theme: 'grid',
    headStyles: {
      fillColor: [60, 60, 60],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 10,
      cellPadding: 6,
      halign: 'center',
      valign: 'middle',
    },
    styles: {
      fontSize: 9,
      cellPadding: 5,
      halign: 'left',
      valign: 'middle',
      lineColor: [200, 200, 200],
      lineWidth: 0.1,
      overflow: 'linebreak',
    },
    alternateRowStyles: {
      fillColor: [245, 245, 245],
    },
    margin: options.margin || { top: 15, left: 15, right: 15, bottom: 30 },
    columnStyles: options.columnStyles || {},
  };
}

/**
 * Fonction utilitaire pour formater les montants
 */
export function formatMontant(montant: number): string {
  return montant.toLocaleString('fr-FR') + ' FCFA';
}

/**
 * Fonction utilitaire pour formater les dates
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('fr-FR');
}

/**
 * Fonction utilitaire pour formater les valeurs vides
 */
export function formatValeur(valeur: any): string {
  if (valeur === null || valeur === undefined || valeur === '') {
    return '—';
  }
  return String(valeur);
}
