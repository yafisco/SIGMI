import { supabase } from '@/lib/supabase';

export interface AuditLog {
  id?: string;
  table_name: string;
  record_id: string;
  action: 'create' | 'update' | 'delete' | 'emit' | 'pay' | 'cancel' | 'convert';
  old_data?: any;
  new_data?: any;
  user_id?: string;
}

export const auditService = {
  /**
   * Logger une action d'audit
   */
  async log(log: AuditLog): Promise<void> {
    await supabase.from('audit_log').insert(log);
  },

  /**
   * Récupérer les logs d'un enregistrement
   */
  async getByRecord(tableName: string, recordId: string): Promise<AuditLog[]> {
    const { data, error } = await supabase
      .from('audit_log')
      .select('*, profiles(nom, prenom)')
      .eq('table_name', tableName)
      .eq('record_id', recordId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },
};
