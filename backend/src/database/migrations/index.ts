import { EnableBtreeGist1797681600000 } from './1797681600000-EnableBtreeGist.js';
import { CreateUsersAndSessions1797681700000 } from './1797681700000-CreateUsersAndSessions.js';
import { CreateCatalog1797681800000 } from './1797681800000-CreateCatalog.js';
import { CreateBookings1797681900000 } from './1797681900000-CreateBookings.js';
import { CreateCheckoutAndMemberships1797682000000 } from './1797682000000-CreateCheckoutAndMemberships.js';
import { BindBookingPassToOwner1797682100000 } from './1797682100000-BindBookingPassToOwner.js';
import { CreateLoyalty1797682200000 } from './1797682200000-CreateLoyalty.js';
import { CreateNotificationsAndPromotions1797682300000 } from './1797682300000-CreateNotificationsAndPromotions.js';
import { CreateAccountSecurity1797682400000 } from './1797682400000-CreateAccountSecurity.js';

export const migrations = [
  EnableBtreeGist1797681600000,
  CreateUsersAndSessions1797681700000,
  CreateCatalog1797681800000,
  CreateBookings1797681900000,
  CreateCheckoutAndMemberships1797682000000,
  BindBookingPassToOwner1797682100000,
  CreateLoyalty1797682200000,
  CreateNotificationsAndPromotions1797682300000,
  CreateAccountSecurity1797682400000,
];
