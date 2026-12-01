/**
 * Fonctions utilitaires pour le formatage de texte
 */

/**
 * Formate un nom avec une majuscule au début de chaque mot
 * Préserve les sigles (BTP, CIIE, DG) et les particules et apostrophes
 * 
 * @param name - Le nom à formater
 * @returns Le nom formaté
 * 
 * Exemples :
 * - "mariama ndiaye" → "Mariama Ndiaye"
 * - "jean-pierre dupont" → "Jean-Pierre Dupont"
 * - "BTP" → "BTP" (sigle préservé)
 * - "CIIE" → "CIIE" (sigle préservé)
 * - "DG" → "DG" (sigle préservé)
 */
export function formatName(name: string): string {
  if (!name) return '';

  // Liste des sigles à préserver en majuscules
  const sigles = ['BTP', 'CIIE', 'DG', 'ING', 'ENR', 'TRD', 'AGR', 'NB', 'FCFA'];
  
  // Liste des particules à ne pas mettre en majuscule
  const particules = ['de', 'du', 'des', 'la', 'le', 'les', 'd', 'l'];

  const words = name.toLowerCase().split(/(\s|-|')/);
  
  const formattedWords = words.map((word, index) => {
    // Si c'est un séparateur, le retourner tel quel
    if (word === '' || word === ' ' || word === '-' || word === "'") {
      return word;
    }

    // Si c'est un sigle, le mettre en majuscules
    if (sigles.includes(word.toUpperCase())) {
      return word.toUpperCase();
    }

    // Si c'est une particule, le laisser en minuscule
    if (particules.includes(word)) {
      return word;
    }

    // Sinon, mettre la première lettre en majuscule
    return word.charAt(0).toUpperCase() + word.slice(1);
  });

  return formattedWords.join('');
}

/**
 * Formate un nom complet (nom + prénom)
 */
export function formatFullName(firstName: string, lastName: string): string {
  const formattedFirstName = formatName(firstName);
  const formattedLastName = formatName(lastName);
  return `${formattedFirstName} ${formattedLastName}`.trim();
}

/**
 * Formate le nom d'un pôle
 */
export function formatPoleName(pole: string): string {
  return formatName(pole);
}
