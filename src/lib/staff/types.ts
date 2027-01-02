import { type MembershipRole } from "@/lib/domain/types";

export interface StaffMember {
  id: string;
  userId: string;
  fullName: string;
  role: MembershipRole;
  isActive: boolean;
  colorIndex: number | null;
}

export interface StaffScheduleSlot {
  id: string;
  membershipId: string;
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
  isActive: boolean;
}

export interface StaffTimeOff {
  id: string;
  membershipId: string;
  startsAt: string;
  endsAt: string;
  reason: string | null;
  createdAt: string;
}

export interface StaffWorkspaceData {
  members: StaffMember[];
  schedules: StaffScheduleSlot[];
  timeOff: StaffTimeOff[];
}
