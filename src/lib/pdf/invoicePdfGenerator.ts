import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { EntiteEmettrice } from '@/types';
import type { Invoice, InvoiceLine, InvoiceTotals } from '@/lib/services/invoiceService';

// Extend jsPDF with autoTable
declare module 'jspdf' {
  interface jsPDF {
    autoTable: typeof autoTable;
    lastAutoTable: {
      finalY: number;
    };
  }
}

/**
 * Générateur de PDF pour factures avec configuration dynamique d'entité
 */

export class InvoicePdfGenerator {
  private doc: jsPDF;
  private entite: EntiteEmettrice;
  private invoice: Invoice;
  private currentPage: number = 1;
  private totalPages: number = 1;

  constructor(entite: EntiteEmettrice, invoice: Invoice) {
    this.entite = entite;
    this.invoice = invoice;
    this.doc = new jsPDF('p', 'mm', 'a4');
    (this.doc as any).autoTable = autoTable;
  }

  /**
   * Générer le PDF complet
   */
  async generate(): Promise<Blob> {
    this.addBackground();
    this.addContent();
    this.addFooter();

    return this.doc.output('blob');
  }

  /**
   * Ajouter le fond de page de l'entité
   */
  private addBackground(): void {
    // TODO: Charger l'image depuis Supabase Storage
    // Pour l'instant, placeholder
    // this.doc.addImage(this.entite.fond_image, 'JPEG', 0, 0, 210, 297);
  }

  /**
   * Ajouter le contenu principal
   */
  private addContent(): void {
    const marges = this.entite.marges;
    const x = marges.cotes;
    let y = marges.haut;
    let tableFinalY = y;

    // Info client
    this.doc.setFontSize(10);
    this.doc.setTextColor(0, 0, 0);
    this.doc.text('Client :', x, y);
    y += 5;
    this.doc.setFontSize(12);
    this.doc.text(this.invoice.client_id, x, y); // TODO: récupérer nom client
    y += 7;

    // Titre du document
    const titre = this.getDocumentTitle();
    this.doc.setFontSize(16);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text(titre, 105, y, { align: 'center' });
    this.doc.setDrawColor(0, 0, 0);
    this.doc.line(x, y + 2, 210 - x, y + 2);
    y += 10;

    // Ref, Date, Échéance
    this.doc.setFontSize(10);
    this.doc.setFont('helvetica', 'normal');
    if (this.invoice.reference) {
      this.doc.text(`Ref : ${this.invoice.reference}`, x, y);
      y += 5;
    }
    this.doc.text(`Date : ${new Date(this.invoice.date_facture).toLocaleDateString('fr-FR')}`, x, y);
    y += 5;
    if (this.invoice.date_echeance) {
      this.doc.text(`Échéance : ${new Date(this.invoice.date_echeance).toLocaleDateString('fr-FR')}`, x, y);
      y += 7;
    }

    // Tableau des lignes
    tableFinalY = this.addTable(x, y);

    // Totaux
    this.addTotals(x, tableFinalY + 10);

    // Montant en lettres
    y = tableFinalY + 30;
    this.doc.setFontSize(10);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Coût et règlement :', x, y);
    this.doc.line(x, y + 2, 210 - x, y + 2);
    y += 7;
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(
      `Le montant est arrêté à : ${this.invoice.totaux.montant_en_lettres} (${this.invoice.totaux.total_ttc.toLocaleString('fr-FR')}) FCFA TTC.`,
      x,
      y
    );

    // Notes client
    if (this.invoice.notes_client) {
      y += 10;
      this.doc.text(this.invoice.notes_client, x, y);
    }

    // Signature
    y = 280 - marges.bas;
    this.doc.setFontSize(10);
    this.doc.text(`Fait à Thiès le ${new Date(this.invoice.date_facture).toLocaleDateString('fr-FR')}`, x, y);
    y += 7;
    this.doc.setFont('helvetica', 'bold');
    this.doc.text('Le Directeur Général', x, y);
    this.doc.setDrawColor(0, 0, 0);
    this.doc.line(x, y + 2, x + 40, y + 2);
  }

  /**
   * Ajouter le tableau des lignes
   */
  private addTable(x: number, y: number): number {
    const headers = this.entite.colonnes_pdf;
    const rows = this.invoice.lignes.map((ligne, index) => {
      const row: string[] = [];
      headers.forEach(header => {
        switch (header) {
          case 'N°':
            row.push(String(index + 1).padStart(2, '0'));
            break;
          case 'Désignation':
            row.push(ligne.designation);
            break;
          case 'Dimensions':
            row.push(ligne.dimensions || '');
            break;
          case 'Quantité':
            row.push(String(ligne.quantite));
            break;
          case 'Prix unitaire':
          case 'Prix unitaire (F CFA)':
            row.push(ligne.prix_unitaire.toLocaleString('fr-FR'));
            break;
          case 'Prix total':
          case 'Montant (F CFA)':
            row.push(ligne.total_ht.toLocaleString('fr-FR'));
            break;
          default:
            row.push('');
        }
      });
      return row;
    });

    (this.doc as any).autoTable({
      startY: y,
      head: [headers],
      body: rows,
      theme: 'grid',
      headStyles: {
        fillColor: [255, 255, 255],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        halign: 'center',
      },
      columnStyles: headers.map((_, i) => ({
        halign: i === headers.length - 1 ? 'right' : 'left',
      })),
      margin: { left: x, right: x },
    });

    return (this.doc as any).lastAutoTable?.finalY || y + 50;
  }

  /**
   * Ajouter le bloc des totaux
   */
  private addTotals(x: number, y: number): void {
    const totaux = this.invoice.totaux;
    const colX = 140;

    this.doc.setFontSize(10);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text(this.entite.libelle_total, colX, y);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(`${totaux.total_ht.toLocaleString('fr-FR')} FCFA`, 190, y, { align: 'right' });
    y += 6;

    if (totaux.remise_globale > 0) {
      this.doc.text('Remise', colX, y);
      this.doc.text(`${totaux.remise_globale.toLocaleString('fr-FR')} FCFA`, 190, y, { align: 'right' });
      y += 6;
    }

    totaux.tva_par_taux.forEach(({ taux, montant }) => {
      this.doc.text(`TVA ${taux}%`, colX, y);
      this.doc.text(`${montant.toLocaleString('fr-FR')} FCFA`, 190, y, { align: 'right' });
      y += 6;
    });

    this.doc.setFont('helvetica', 'bold');
    this.doc.text('TOTAL TTC', colX, y);
    this.doc.text(`${totaux.total_ttc.toLocaleString('fr-FR')} FCFA`, 190, y, { align: 'right' });
  }

  /**
   * Ajouter le pied de page avec pagination
   */
  private addFooter(): void {
    const marges = this.entite.marges;
    const y = 297 - marges.bas - 5;

    this.doc.setFontSize(8);
    this.doc.setTextColor(128, 128, 128);
    this.doc.text(`Page ${this.currentPage} / ${this.totalPages}`, 190, y, { align: 'right' });
  }

  /**
   * Obtenir le titre du document
   */
  private getDocumentTitle(): string {
    const prefixe = this.entite.prefixe;
    const numero = this.invoice.numero_facture || 'BROUILLON';
    const type = this.invoice.type_document === 'facture' ? 'FACTURE' : 
                 this.invoice.type_document === 'proforma' ? 'FACTURE PROFORMA' : 'AVOIR';
    return `${type} N° ${prefixe}-${numero}`;
  }
}

/**
 * Fonction utilitaire pour générer un PDF de facture
 */
export async function generateInvoicePdf(
  entite: EntiteEmettrice,
  invoice: Invoice
): Promise<Blob> {
  const generator = new InvoicePdfGenerator(entite, invoice);
  return generator.generate();
}
