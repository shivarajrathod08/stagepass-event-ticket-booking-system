import type { SyntheticEvent } from 'react';
import type { EventCategory } from '../types/event.types';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatEventDate(isoDate: string): string {
  const date = new Date(isoDate);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function toDatetimeLocalInput(isoDate: string): string {
  const date = new Date(isoDate);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function isPastDate(isoDate: string): boolean {
  return new Date(isoDate).getTime() <= Date.now();
}

export function getCategoryLabel(category: EventCategory): string {
  const labels: Record<EventCategory, string> = {
    CONCERT: 'Concert',
    CONFERENCE: 'Conference',
    SPORTS: 'Sports',
    THEATRE: 'Theatre',
  };
  return labels[category];
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'SP';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function calculateTotalAmount(unitPrice: number, tickets: number): number {
  const cents = Math.round(unitPrice * 100);
  return (cents * tickets) / 100;
}

export function getFallbackImageForCategory(category: EventCategory): string {
  const fallbacks: Record<EventCategory, string> = {
    CONCERT: '/images/events/concert-midnight-echoes.jpg',
    CONFERENCE: '/images/events/conference-cloudscale.jpg',
    SPORTS: '/images/events/sports-premier-finals.jpg',
    THEATRE: '/images/events/theatre-glass-menagerie.jpg',
  };
  return fallbacks[category];
}

export function handleEventImageError(
  event: SyntheticEvent<HTMLImageElement>,
  category: EventCategory,
): void {
  const target = event.currentTarget;
  if (target.dataset.fallbackApplied === 'true') {
    return;
  }
  target.dataset.fallbackApplied = 'true';
  target.src = getFallbackImageForCategory(category);
}
