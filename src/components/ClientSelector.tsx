'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, Plus, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface Client {
  id: string;
  nom: string;
  email?: string;
  telephone?: string;
}

interface ClientSelectorProps {
  value?: string;
  onChange: (clientId: string) => void;
  placeholder?: string;
  allowCreate?: boolean;
  onCreateClient?: (nom: string) => Promise<void>;
}

export default function ClientSelector({
  value,
  onChange,
  placeholder = 'Rechercher un client...',
  allowCreate = true,
  onCreateClient,
}: ClientSelectorProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState<Client[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [showCreateOption, setShowCreateOption] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Charger le client sélectionné
  useEffect(() => {
    if (value) {
      loadClient(value);
    }
  }, [value]);

  // Recherche avec debounce
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      if (searchTerm.length >= 2) {
        searchClients(searchTerm);
      } else {
        setSuggestions([]);
        setShowCreateOption(false);
      }
    }, 300);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [searchTerm, allowCreate]);

  const loadClient = async (clientId: string) => {
    const { data } = await supabase
      .from('clients')
      .select('id, nom, email, telephone')
      .eq('id', clientId)
      .single();
    if (data) {
      setSelectedClient(data);
      setSearchTerm(data.nom);
    }
  };

  const searchClients = async (term: string) => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('clients')
        .select('id, nom, email, telephone')
        .ilike('nom', `%${term}%`)
        .eq('statut', 'client')
        .limit(20);
      setSuggestions(data || []);
      setShowCreateOption(allowCreate && (!data || data.length === 0));
    } catch (error) {
      console.error('Erreur recherche clients:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (client: Client) => {
    setSelectedClient(client);
    setSearchTerm(client.nom);
    onChange(client.id);
    setIsOpen(false);
  };

  const handleCreate = async () => {
    if (onCreateClient && searchTerm.trim()) {
      await onCreateClient(searchTerm.trim());
      setIsOpen(false);
    }
  };

  const handleClear = () => {
    setSelectedClient(null);
    setSearchTerm('');
    onChange('');
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
    } else if (e.key === 'ArrowDown' && isOpen) {
      e.preventDefault();
      const firstOption = document.querySelector('[role="option"]') as HTMLElement;
      firstOption?.focus();
    }
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full pl-10 pr-10 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
        />
        {selectedClient && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isOpen && (suggestions.length > 0 || showCreateOption) && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-auto">
          {loading && (
            <div className="px-4 py-3 text-sm text-slate-500">Recherche...</div>
          )}

          {suggestions.map((client) => (
            <button
              key={client.id}
              type="button"
              role="option"
              onClick={() => handleSelect(client)}
              className="w-full px-4 py-3 text-left hover:bg-slate-50 focus:bg-slate-50 focus:outline-none border-b border-slate-100 last:border-0"
            >
              <div className="font-medium text-slate-900">{client.nom}</div>
              {client.email && (
                <div className="text-sm text-slate-500">{client.email}</div>
              )}
            </button>
          ))}

          {showCreateOption && searchTerm.trim() && (
            <button
              type="button"
              onClick={handleCreate}
              className="w-full px-4 py-3 text-left hover:bg-blue-50 focus:bg-blue-50 focus:outline-none border-t border-slate-100 text-blue-600"
            >
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                <span>Créer le client "{searchTerm}"</span>
              </div>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
