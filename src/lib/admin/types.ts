import { type MembershipRole } from "@/lib/domain/types";

export interface AdminSalon {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  email: string;
  fullName: string | null;
}

export interface AdminMembership {
  id: string;
  salonId: string;
  userId: string;
  role: MembershipRole;
  isActive: boolean;
  fullName: string | null;
}
