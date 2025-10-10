import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatFundName(name: string) {
  return name.replaceAll('_', ' ').replaceAll('-', ' - ');
}
