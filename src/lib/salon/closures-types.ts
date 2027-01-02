export interface SalonClosure {
  id: string;
  salonId: string;
  name: string;
  startsAt: string;
  endsAt: string;
  isRecurring: boolean;
  recurrenceRule: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SalonClosuresData {
  closures: SalonClosure[];
}
