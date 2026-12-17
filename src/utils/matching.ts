import { Demand, Property } from '../types';

export interface PropertyMatchResult {
  property: Property;
  score: number;
  reasons: string[];
}

export function calculateMatchScore(demand: Demand, property: Property): PropertyMatchResult | null {
  if (property.status === 'Satıldı' || property.status === 'Kiralandı') {
    return null;
  }

  let score = 0;
  const reasons: string[] = [];

  // 1. Listing type must match (40 pts)
  if (property.listingType === demand.listingType) {
    score += 30;
    reasons.push(`${demand.listingType} uygun`);
  } else {
    return null;
  }

  // 2. Category match (20 pts)
  if (demand.category === 'Tümü' || property.category === demand.category) {
    score += 20;
    reasons.push(property.category);
  } else {
    return null;
  }

  // 3. Location match (25 pts)
  const norm = (s: string) => s.trim().toLocaleLowerCase('tr-TR');
  if (!demand.city || norm(property.city) === norm(demand.city)) {
    score += 10;
    if (!demand.district || norm(property.district) === norm(demand.district)) {
      score += 10;
      reasons.push(`${property.district}`);
      if (!demand.neighborhood || norm(property.neighborhood).includes(norm(demand.neighborhood))) {
        score += 5;
        if (demand.neighborhood) reasons.push(property.neighborhood);
      }
    }
  }

  // 4. Budget match (15 pts)
  if (property.currency === demand.currency) {
    const withinMax = demand.maxPrice <= 0 || property.price <= demand.maxPrice * 1.1;
    const withinMin = demand.minPrice <= 0 || property.price >= demand.minPrice * 0.85;
    if (withinMax && withinMin) {
      if (demand.maxPrice <= 0 || property.price <= demand.maxPrice) {
        score += 15;
        reasons.push('Bütçeye tam uygun');
      } else {
        score += 8;
        reasons.push('Bütçeye yakın (+%10)');
      }
    }
  } else {
    score += 5;
  }

  // 5. Room count & sqm match (10 pts)
  if (!demand.roomCount || demand.roomCount === 'Tümü' || property.roomCount === demand.roomCount) {
    score += 5;
    if (demand.roomCount && demand.roomCount !== 'Tümü') reasons.push(property.roomCount);
  }

  if (demand.minSqm <= 0 || property.netSqm >= demand.minSqm || property.grossSqm >= demand.minSqm) {
    score += 5;
    if (demand.minSqm > 0) reasons.push(`${property.netSqm} m² net`);
  }

  const clamped = Math.min(100, score);
  if (clamped < 55) return null;

  return {
    property,
    score: clamped,
    reasons,
  };
}

export function findMatchesForDemand(demand: Demand, properties: Property[]): PropertyMatchResult[] {
  return properties
    .map((p) => calculateMatchScore(demand, p))
    .filter((item): item is PropertyMatchResult => item !== null)
    .sort((a, b) => b.score - a.score);
}

export function findMatchingDemandsForProperty(property: Property, demands: Demand[]) {
  return demands
    .filter((d) => d.status !== 'Tamamlandı')
    .map((d) => {
      const res = calculateMatchScore(d, property);
      return res ? { demand: d, score: res.score, reasons: res.reasons } : null;
    })
    .filter((x): x is { demand: Demand; score: number; reasons: string[] } => x !== null)
    .sort((a, b) => b.score - a.score);
}
