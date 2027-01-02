import { cache } from "react";
import { type MembershipRole } from "@/lib/domain/types";
import { getDashboardContext } from "@/lib/dashboard/context";

export interface SalonContext {
  userId: string;
  userEmail: string | null;
  fullName: string | null;
  salonId: string;
  salonName: string;
  salonAddress: string | null;
  salonPhone: string | null;
  salonEmail: string | null;
  timezone: string;
  role: MembershipRole;
  membershipId: string;
}

export const getSalonContext = cache(async (): Promise<SalonContext | null> => {
  const context = await getDashboardContext();
  if (!context || !context.salon || !context.role || !context.membershipId) {
    return null;
  }

  return {
    userId: context.userId,
    userEmail: context.userEmail,
    fullName: context.fullName,
    salonId: context.salon.id,
    salonName: context.salon.name,
    salonAddress: context.salon.address,
    salonPhone: context.salon.phone,
    salonEmail: context.salon.email,
    timezone: context.salon.timezone,
    role: context.role,
    membershipId: context.membershipId,
  };
});
