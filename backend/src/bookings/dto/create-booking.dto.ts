import { IsUUID } from 'class-validator';

export class CreateBookingDto {
  /** The slot to book: a hall rental slot or a place in a section slot. */
  @IsUUID()
  slotId: string;
}
