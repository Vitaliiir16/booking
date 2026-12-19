import type { Membership } from './membership.entity.js';
import type { PassState } from './membership-enums.js';

export function passState(pass: Membership, now: Date): PassState {
  if (pass.status === 'CANCELLED') return 'CANCELLED';
  if (pass.expiresAt <= now) return 'EXPIRED';
  if (pass.remainingVisits === 0) return 'USED_UP';
  return 'ACTIVE';
}
