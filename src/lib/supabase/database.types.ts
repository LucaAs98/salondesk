
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "appointment_services": {
                  Row: {
                    "appointment_id": string,"duration_minutes": number,"id": string,"quantity": number,"salon_id": string,"service_id": string,"service_name": string,"unit_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "appointment_id": string,"duration_minutes": number,"id"?: string,"quantity"?: number,"salon_id": string,"service_id": string,"service_name": string,"unit_price": number
                  }
                  Update: {
                    "appointment_id"?: string,"duration_minutes"?: number,"id"?: string,"quantity"?: number,"salon_id"?: string,"service_id"?: string,"service_name"?: string,"unit_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointment_services_appointment_same_salon"
      columns: ["appointment_id","salon_id"]
isOneToOne: false
      referencedRelation: "appointments"
      referencedColumns: ["id","salon_id"]
    },{
      foreignKeyName: "appointment_services_service_same_salon"
      columns: ["service_id","salon_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id","salon_id"]
    }
                  ]
                },"appointments": {
                  Row: {
                    "created_at": string,"customer_id": string,"ends_at": string,"id": string,"notes": string | null,"salon_id": string,"staff_id": string | null,"starts_at": string,"status": Database["public"]['Enums']["appointment_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_id": string,"ends_at": string,"id"?: string,"notes"?: string | null,"salon_id": string,"staff_id"?: string | null,"starts_at": string,"status"?: Database["public"]['Enums']["appointment_status"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"customer_id"?: string,"ends_at"?: string,"id"?: string,"notes"?: string | null,"salon_id"?: string,"staff_id"?: string | null,"starts_at"?: string,"status"?: Database["public"]['Enums']["appointment_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointments_customer_same_salon"
      columns: ["customer_id","salon_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id","salon_id"]
    },{
      foreignKeyName: "appointments_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_staff_same_salon"
      columns: ["staff_id","salon_id"]
isOneToOne: false
      referencedRelation: "memberships"
      referencedColumns: ["id","salon_id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"email": string | null,"first_name": string,"id": string,"last_name": string | null,"notes": string | null,"phone": string | null,"salon_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"email"?: string | null,"first_name": string,"id"?: string,"last_name"?: string | null,"notes"?: string | null,"phone"?: string | null,"salon_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"email"?: string | null,"first_name"?: string,"id"?: string,"last_name"?: string | null,"notes"?: string | null,"phone"?: string | null,"salon_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"memberships": {
                  Row: {
                    "color_index": number | null,"created_at": string,"deleted_at": string | null,"full_name": string | null,"id": string,"is_active": boolean,"role": Database["public"]['Enums']["membership_role"],"salon_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color_index"?: number | null,"created_at"?: string,"deleted_at"?: string | null,"full_name"?: string | null,"id"?: string,"is_active"?: boolean,"role"?: Database["public"]['Enums']["membership_role"],"salon_id": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "color_index"?: number | null,"created_at"?: string,"deleted_at"?: string | null,"full_name"?: string | null,"id"?: string,"is_active"?: boolean,"role"?: Database["public"]['Enums']["membership_role"],"salon_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memberships_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"salon_closures": {
                  Row: {
                    "created_at": string,"ends_at": string,"id": string,"is_recurring": boolean,"name": string,"recurrence_rule": string | null,"salon_id": string,"starts_at": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"ends_at": string,"id"?: string,"is_recurring"?: boolean,"name": string,"recurrence_rule"?: string | null,"salon_id": string,"starts_at": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"ends_at"?: string,"id"?: string,"is_recurring"?: boolean,"name"?: string,"recurrence_rule"?: string | null,"salon_id"?: string,"starts_at"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "salon_closures_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"salons": {
                  Row: {
                    "address": string | null,"created_at": string,"created_by": string,"deleted_at": string | null,"email": string | null,"id": string,"name": string,"phone": string | null,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"created_at"?: string,"created_by": string,"deleted_at"?: string | null,"email"?: string | null,"id"?: string,"name": string,"phone"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"created_at"?: string,"created_by"?: string,"deleted_at"?: string | null,"email"?: string | null,"id"?: string,"name"?: string,"phone"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"services": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"description": string | null,"duration_minutes": number,"id": string,"is_active": boolean,"name": string,"price": number,"salon_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"description"?: string | null,"duration_minutes": number,"id"?: string,"is_active"?: boolean,"name": string,"price": number,"salon_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"description"?: string | null,"duration_minutes"?: number,"id"?: string,"is_active"?: boolean,"name"?: string,"price"?: number,"salon_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "services_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"staff_schedules": {
                  Row: {
                    "day_of_week": number,"end_minute": number,"id": string,"is_active": boolean,"membership_id": string,"salon_id": string,"start_minute": number
                  }
                  ComputedFields: never
                  Insert: {
                    "day_of_week": number,"end_minute": number,"id"?: string,"is_active"?: boolean,"membership_id": string,"salon_id": string,"start_minute": number
                  }
                  Update: {
                    "day_of_week"?: number,"end_minute"?: number,"id"?: string,"is_active"?: boolean,"membership_id"?: string,"salon_id"?: string,"start_minute"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_schedules_membership_same_salon"
      columns: ["membership_id","salon_id"]
isOneToOne: false
      referencedRelation: "memberships"
      referencedColumns: ["id","salon_id"]
    }
                  ]
                },"super_admins": {
                  Row: {
                    "created_at": string,"email": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string
                  }
                  Relationships: [
                    
                  ]
                },"time_off": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"ends_at": string,"id": string,"membership_id": string,"reason": string | null,"salon_id": string,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"ends_at": string,"id"?: string,"membership_id": string,"reason"?: string | null,"salon_id": string,"starts_at": string
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"ends_at"?: string,"id"?: string,"membership_id"?: string,"reason"?: string | null,"salon_id"?: string,"starts_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "time_off_membership_same_salon"
      columns: ["membership_id","salon_id"]
isOneToOne: false
      referencedRelation: "memberships"
      referencedColumns: ["id","salon_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_delete_salon":
{ Args: { "p_salon_id": string }; Returns: undefined
                           },
"admin_list_users":
{ Args: Record<PropertyKey, never>; Returns: {
              "email": string,"full_name": string,"id": string
            }[]
                           },
"can_manage_membership":
{ Args: { "p_membership_id": string,"p_salon_id": string }; Returns: boolean
                           },
"has_salon_role":
{ Args: { "p_roles": (Database["public"]['Enums']["membership_role"])[],"p_salon_id": string }; Returns: boolean
                           },
"is_salon_member":
{ Args: { "p_salon_id": string }; Returns: boolean
                           },
"is_super_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           }
          }
          Enums: {
            "appointment_status": "SCHEDULED"|"COMPLETED"|"CANCELLED"|"NO_SHOW","membership_role": "OWNER"|"ADMIN"|"STAFF"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "appointment_status": ["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW"],"membership_role": ["OWNER", "ADMIN", "STAFF"]
          }
        }
} as const
