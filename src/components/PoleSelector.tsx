'use client';

import { useState } from 'react';
import { Building2, ChevronDown } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { POLE_OPTIONS } from '@/lib/constants';
import type { Pole } from '@/types';

interface PoleSelectorProps {
  selectedPole: Pole | 'all' | null;
  onPoleChange: (pole: Pole | 'all' | null) => void;
  label?: string;
  alwaysVisible?: boolean;
  showAllOption?: boolean;
}

export default function PoleSelector({ selectedPole, onPoleChange, label = 'Pôle', alwaysVisible = false, showAllOption = true }: PoleSelectorProps) {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  // Le sélecteur de pôle n'est visible que pour DG et comptable, sauf si alwaysVisible est demandé (formulaires de saisie)
  const canSelectPole = alwaysVisible || user?.role === 'direction_generale' || user?.role === 'finance_comptabilite';

  if (!canSelectPole) return null;

  const poles = POLE_OPTIONS.filter((p) => p.value !== 'transversal');

  const selectedLabel = selectedPole === 'all'
    ? (showAllOption ? 'Tous les pôles' : 'Sélectionner un pôle')
    : selectedPole === null
      ? 'Aucun pôle'
      : poles.find((p) => p.value === selectedPole)?.label;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-slate-200 rounded-xl hover:border-[#1D4ED8] transition-colors"
      >
        <Building2 className="w-4 h-4 text-[#1D4ED8]" />
        <span className="text-sm font-medium text-slate-700">{label}: {selectedLabel}</span>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-lg z-50">
          <div className="p-2">
            {showAllOption && (
              <button
                type="button"
                onClick={() => {
                  onPoleChange('all');
                  setIsOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  selectedPole === 'all' ? 'bg-[#1D4ED8] text-white' : 'hover:bg-slate-100 text-slate-700'
                }`}
              >
                Tous les pôles
              </button>
            )}
            {poles.map((pole) => (
              <button
                key={pole.value}
                type="button"
                onClick={() => {
                  onPoleChange(pole.value as Pole);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  selectedPole === pole.value ? 'bg-[#1D4ED8] text-white' : 'hover:bg-slate-100 text-slate-700'
                }`}
              >
                {pole.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
