import { type Database } from "@/lib/supabase/database.types";

export type MembershipRole = Database["public"]["Enums"]["membership_role"];
export type AppointmentStatus = Database["public"]["Enums"]["appointment_status"];

export type SalonRow = Database["public"]["Tables"]["salons"]["Row"];
export type MembershipRow = Database["public"]["Tables"]["memberships"]["Row"];
export type CustomerRow = Database["public"]["Tables"]["customers"]["Row"];
export type ServiceRow = Database["public"]["Tables"]["services"]["Row"];
export type AppointmentRow = Database["public"]["Tables"]["appointments"]["Row"];
export type AppointmentServiceRow =
  Database["public"]["Tables"]["appointment_services"]["Row"];
export type StaffScheduleRow = Database["public"]["Tables"]["staff_schedules"]["Row"];
export type TimeOffRow = Database["public"]["Tables"]["time_off"]["Row"];
