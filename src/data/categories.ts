import {
  Bus,
  Droplets,
  Flame,
  Home,
  Milk,
  MoreHorizontal,
  Pill,
  Salad,
  ShoppingBasket,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type {ExpenseCategory, Language} from '../types';

export interface CategoryMeta {
  id: ExpenseCategory;
  hi: string;
  en: string;
  icon: LucideIcon;
  color: string; // Hex for SVG charts & visual bars
  bgClass: string;
  textClass: string;
}

export const EXPENSE_CATEGORIES: CategoryMeta[] = [
  {
    id: 'vegetables',
    hi: 'सब्ज़ी',
    en: 'Vegetables',
    icon: Salad,
    color: '#15803D',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
  },
  {
    id: 'electricity',
    hi: 'बिजली बिल',
    en: 'Electricity Bill',
    icon: Zap,
    color: '#1D4ED8',
    bgClass: 'bg-blue-50',
    textClass: 'text-blue-700',
  },
  {
    id: 'rent',
    hi: 'कमरा किराया',
    en: 'Room Rent',
    icon: Home,
    color: '#0F766E',
    bgClass: 'bg-teal-50',
    textClass: 'text-teal-700',
  },
  {
    id: 'grocery',
    hi: 'राशन',
    en: 'Grocery / Ration',
    icon: ShoppingBasket,
    color: '#047857',
    bgClass: 'bg-green-50',
    textClass: 'text-green-700',
  },
  {
    id: 'milk',
    hi: 'दूध',
    en: 'Milk',
    icon: Milk,
    color: '#0369A1',
    bgClass: 'bg-sky-50',
    textClass: 'text-sky-700',
  },
  {
    id: 'gas',
    hi: 'गैस सिलेंडर',
    en: 'Gas Cylinder',
    icon: Flame,
    color: '#B45309',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-700',
  },
  {
    id: 'water',
    hi: 'पानी बिल',
    en: 'Water Bill',
    icon: Droplets,
    color: '#0284C7',
    bgClass: 'bg-cyan-50',
    textClass: 'text-cyan-700',
  },
  {
    id: 'medicine',
    hi: 'दवाई',
    en: 'Medicine',
    icon: Pill,
    color: '#BE123C',
    bgClass: 'bg-rose-50',
    textClass: 'text-rose-700',
  },
  {
    id: 'transport',
    hi: 'यातायात',
    en: 'Transportation',
    icon: Bus,
    color: '#4338CA',
    bgClass: 'bg-indigo-50',
    textClass: 'text-indigo-700',
  },
  {
    id: 'other',
    hi: 'अन्य खर्च',
    en: 'Other Expenses',
    icon: MoreHorizontal,
    color: '#475569',
    bgClass: 'bg-slate-100',
    textClass: 'text-slate-700',
  },
];

export const CATEGORY_MAP: Record<ExpenseCategory, CategoryMeta> = EXPENSE_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ExpenseCategory, CategoryMeta>,
);

export const VALID_CATEGORY_IDS = new Set<string>(EXPENSE_CATEGORIES.map((c) => c.id));

export function getCategoryLabel(category: ExpenseCategory, lang: Language): string {
  const meta = CATEGORY_MAP[category];
  return meta ? meta[lang] : category;
}
