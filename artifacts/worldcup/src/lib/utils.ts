import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getFlagEmoji(countryCode: string): string {
  if (!countryCode || countryCode.length < 2) return '🏳️';
  const codePoints = countryCode.toUpperCase().slice(0, 2)
    .split('').map(c => 127397 + c.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}
