import {
  AlertTriangle,
  BarChart3,
  FileText,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import type { ActiveTab, Language } from '../types/calculator';
import { TRANSLATIONS } from '../i18n/translations';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  lang: Language;
  risksCount: number;
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  lang,
  risksCount,
}: MobileBottomNavProps) {
  const t = TRANSLATIONS[lang];

  const items: Array<{ id: ActiveTab; label: string; icon: typeof SlidersHorizontal; count?: number }> = [
    { id: 'params', label: t.navMobile.params, icon: SlidersHorizontal },
    { id: 'estimate', label: t.navMobile.estimate, icon: BarChart3 },
    { id: 'risks', label: t.navMobile.risks, icon: AlertTriangle, count: risksCount },
    { id: 'quote', label: t.navMobile.quote, icon: FileText },
    { id: 'settings', label: t.navMobile.settings, icon: Wrench },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0A101C]/95 backdrop-blur-md border-t border-slate-800 pb-safe"
    >
      <div className="grid grid-cols-5 items-center h-[58px] max-w-xl mx-auto px-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center min-h-[48px] px-1 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-teal-400 ${
                active ? 'text-teal-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-[20px] h-[20px]" strokeWidth={active ? 2.2 : 1.8} />
              <span className="text-[10px] font-medium tracking-tight mt-0.5 truncate max-w-full">
                {item.label}
                {item.count !== undefined ? ` (${item.count})` : ''}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
