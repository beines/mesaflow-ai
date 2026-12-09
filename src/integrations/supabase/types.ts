export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      operational_events: {
        Row: {
          duration_minutes: number | null
          event_timestamp: string
          event_type: string
          id: string
          metadata: NonNullable<Json>
          restaurant_id: string
          table_id: string | null
        }
        ComputedFields: never
        Insert: {
          duration_minutes?: number | null
          event_timestamp?: string
          event_type: string
          id?: string
          metadata?: NonNullable<Json>
          restaurant_id: string
          table_id?: string | null
        }
        Update: {
          duration_minutes?: number | null
          event_timestamp?: string
          event_type?: string
          id?: string
          metadata?: NonNullable<Json>
          restaurant_id?: string
          table_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "operational_events_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operational_events_restaurant_id_table_id_fkey"
            columns: ["restaurant_id", "table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["restaurant_id", "id"]
          },
        ]
      }
      queue: {
        Row: {
          arrival_time: string
          closed_at: string | null
          customer_name: string
          estimated_wait_minutes: number
          id: string
          party_size: number
          restaurant_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          arrival_time?: string
          closed_at?: string | null
          customer_name: string
          estimated_wait_minutes?: number
          id?: string
          party_size: number
          restaurant_id: string
          status?: string
        }
        Update: {
          arrival_time?: string
          closed_at?: string | null
          customer_name?: string
          estimated_wait_minutes?: number
          id?: string
          party_size?: number
          restaurant_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "queue_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      reservations: {
        Row: {
          created_at: string
          customer_name: string
          id: string
          party_size: number
          reservation_time: string
          restaurant_id: string
          status: string
          table_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_name: string
          id?: string
          party_size: number
          reservation_time: string
          restaurant_id: string
          status?: string
          table_id?: string | null
        }
        Update: {
          created_at?: string
          customer_name?: string
          id?: string
          party_size?: number
          reservation_time?: string
          restaurant_id?: string
          status?: string
          table_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reservations_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_restaurant_id_table_id_fkey"
            columns: ["restaurant_id", "table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["restaurant_id", "id"]
          },
        ]
      }
      restaurant_memberships: {
        Row: {
          restaurant_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          restaurant_id: string
          role: string
          user_id: string
        }
        Update: {
          restaurant_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_memberships_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          created_at: string
          id: string
          name: string
          timezone: string
          total_tables: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          timezone?: string
          total_tables?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          timezone?: string
          total_tables?: number
        }
        Relationships: []
      }
      simulations: {
        Row: {
          calculated_results: NonNullable<Json>
          created_at: string
          created_by: string
          id: string
          input_parameters: NonNullable<Json>
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          calculated_results: NonNullable<Json>
          created_at?: string
          created_by: string
          id?: string
          input_parameters: NonNullable<Json>
          restaurant_id: string
        }
        Update: {
          calculated_results?: NonNullable<Json>
          created_at?: string
          created_by?: string
          id?: string
          input_parameters?: NonNullable<Json>
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "simulations_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      tables: {
        Row: {
          area: string
          capacity: number
          id: string
          occupied_at: string | null
          party_size: number | null
          released_at: string | null
          restaurant_id: string
          status: string
          table_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area?: string
          capacity: number
          id?: string
          occupied_at?: string | null
          party_size?: number | null
          released_at?: string | null
          restaurant_id: string
          status?: string
          table_number: number
          updated_at?: string
        }
        Update: {
          area?: string
          capacity?: number
          id?: string
          occupied_at?: string | null
          party_size?: number | null
          released_at?: string | null
          restaurant_id?: string
          status?: string
          table_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tables_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      restaurant_access: {
        Args: { rid: string; writing?: boolean }
        Returns: boolean
      }
      restaurant_admin: { Args: { rid: string }; Returns: boolean }
      run_capacity_simulation: {
        Args: {
          added_tables?: number
          arrivals_per_hour: number
          rid: string
          service_minutes: number
        }
        Returns: {
          calculated_results: NonNullable<Json>
          created_at: string
          created_by: string
          id: string
          input_parameters: NonNullable<Json>
          restaurant_id: string
        }
        SetofOptions: {
          from: "*"
          to: "simulations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
