import { type MembershipRole } from "@/lib/domain/types";

export const ACTIVE_SALON_COOKIE = "salondesk_active_salon";

export interface SalonSwitchOption {
  salonId: string;
  salonName: string;
  role: MembershipRole;
}
