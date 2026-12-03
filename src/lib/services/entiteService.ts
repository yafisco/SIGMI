import { supabase } from '@/lib/supabase';
import type { EntiteEmettrice, CreateEntiteEmettriceInput, UpdateEntiteEmettriceInput } from '@/types';

/**
 * Service pour la gestion des entités émettrices de factures
 */
export const entiteService = {
  /**
   * Récupérer toutes les entités émettrices
   */
  async getAll(): Promise<EntiteEmettrice[]> {
    const { data, error } = await supabase
      .from('entites_emettrices')
      .select('*')
      .order('est_defaut', { ascending: false })
      .order('nom', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  /**
   * Récupérer l'entité par défaut
   */
  async getDefault(): Promise<EntiteEmettrice | null> {
    const { data, error } = await supabase
      .from('entites_emettrices')
      .select('*')
      .eq('est_defaut', true)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Aucun résultat
      throw error;
    }
    return data;
  },

  /**
   * Récupérer une entité par ID
   */
  async getById(id: string): Promise<EntiteEmettrice | null> {
    const { data, error } = await supabase
      .from('entites_emettrices')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data;
  },

  /**
   * Récupérer une entité par préfixe
   */
  async getByPrefixe(prefixe: string): Promise<EntiteEmettrice | null> {
    const { data, error } = await supabase
      .from('entites_emettrices')
      .select('*')
      .eq('prefixe', prefixe)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }
    return data;
  },

  /**
   * Créer une nouvelle entité émettrice
   */
  async create(input: CreateEntiteEmettriceInput): Promise<EntiteEmettrice> {
    const { data, error } = await supabase
      .from('entites_emettrices')
      .insert(input)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Mettre à jour une entité émettrice
   */
  async update(input: UpdateEntiteEmettriceInput): Promise<EntiteEmettrice> {
    const { id, ...updateData } = input;
    const { data, error } = await supabase
      .from('entites_emettrices')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Supprimer une entité émettrice
   */
  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('entites_emettrices')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  /**
   * Définir une entité comme entité par défaut
   */
  async setAsDefault(id: string): Promise<void> {
    // D'abord, retirer le statut par défaut de toutes les entités
    await supabase
      .from('entites_emettrices')
      .update({ est_defaut: false })
      .neq('id', id);

    // Ensuite, définir la nouvelle entité par défaut
    const { error } = await supabase
      .from('entites_emettrices')
      .update({ est_defaut: true })
      .eq('id', id);

    if (error) throw error;
  }
};
