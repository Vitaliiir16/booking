import { useAdminCenters, useAdminHalls, useAdminSections, useAdminTrainers } from '../api/admin';
import type { Hall, Section, Slot } from '../api/catalog';

function hiddenText(inactive: string[]): string | null {
  if (inactive.length === 0) return null;
  const names = inactive.length === 1 ? `the ${inactive[0]} is` : `the ${inactive.join(' and the ')} are`;
  return `Hidden from customers: ${names} inactive`;
}

/**
 * A child keeps its own Active flag when a parent is deactivated; customers just stop seeing it.
 * These checks say which parent hides an item that looks active in the admin list.
 */
export function useHiddenBy() {
  const centers = new Map((useAdminCenters().data ?? []).map((center) => [center.id, center]));
  const halls = new Map((useAdminHalls().data ?? []).map((hall) => [hall.id, hall]));
  const trainers = new Map((useAdminTrainers().data ?? []).map((trainer) => [trainer.id, trainer]));
  const sections = new Map((useAdminSections().data ?? []).map((section) => [section.id, section]));
  const off = (map: Map<string, { active: boolean }>, id: string | null, name: string) =>
    id !== null && map.get(id)?.active === false ? [name] : [];

  return {
    hall: (hall: Hall) => hiddenText(off(centers, hall.centerId, 'centre')),
    section: (section: Section) =>
      hiddenText([
        ...off(centers, section.centerId, 'centre'),
        ...off(halls, section.hallId, 'hall'),
        ...off(trainers, section.trainerId, 'trainer'),
      ]),
    slot: (slot: Slot) =>
      hiddenText([
        ...off(centers, halls.get(slot.hallId)?.centerId ?? null, 'centre'),
        ...off(halls, slot.hallId, 'hall'),
        ...off(sections, slot.sectionId, 'section'),
        ...off(trainers, slot.trainerId, 'trainer'),
      ]),
  };
}
