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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      cashflows: {
        Row: {
          cashflow: number
          dt: string
          fund_id: string
          model_id: string
          strategy_id: string
        }
        Insert: {
          cashflow: number
          dt: string
          fund_id: string
          model_id: string
          strategy_id: string
        }
        Update: {
          cashflow?: number
          dt?: string
          fund_id?: string
          model_id?: string
          strategy_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cashflows_fund_id_fkey"
            columns: ["fund_id"]
            isOneToOne: false
            referencedRelation: "funds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cashflows_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cashflows_strategy_id_fkey"
            columns: ["strategy_id"]
            isOneToOne: false
            referencedRelation: "strategies"
            referencedColumns: ["id"]
          },
        ]
      }
      etl_runs: {
        Row: {
          details: Json | null
          finished_at: string | null
          id: string
          run_key: string
          started_at: string
          status: string
        }
        Insert: {
          details?: Json | null
          finished_at?: string | null
          id?: string
          run_key: string
          started_at?: string
          status: string
        }
        Update: {
          details?: Json | null
          finished_at?: string | null
          id?: string
          run_key?: string
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      fund_graphs: {
        Row: {
          dt_generated: string
          end_date: string
          fund_id: string
          kind: string
          model_id: string
          period_window: string
          start_date: string
          strategy_id: string
          url: string
        }
        Insert: {
          dt_generated?: string
          end_date: string
          fund_id: string
          kind: string
          model_id: string
          period_window: string
          start_date: string
          strategy_id: string
          url: string
        }
        Update: {
          dt_generated?: string
          end_date?: string
          fund_id?: string
          kind?: string
          model_id?: string
          period_window?: string
          start_date?: string
          strategy_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "fund_graphs_fund_id_fkey"
            columns: ["fund_id"]
            isOneToOne: false
            referencedRelation: "funds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fund_graphs_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fund_graphs_strategy_id_fkey"
            columns: ["strategy_id"]
            isOneToOne: false
            referencedRelation: "strategies"
            referencedColumns: ["id"]
          },
        ]
      }
      fund_navs: {
        Row: {
          dt: string
          fund_id: string
          nav: number
        }
        Insert: {
          dt: string
          fund_id: string
          nav: number
        }
        Update: {
          dt?: string
          fund_id?: string
          nav?: number
        }
        Relationships: [
          {
            foreignKeyName: "fund_navs_fund_id_fkey"
            columns: ["fund_id"]
            isOneToOne: false
            referencedRelation: "funds"
            referencedColumns: ["id"]
          },
        ]
      }
      fund_period_stats: {
        Row: {
          avg_nav: number | null
          computed_at: string
          duration_months: number
          end_date: string
          fund_id: string
          model_id: string
          number_of_investments: number
          period_window: string
          start_date: string
          strategy_id: string
          total_investment_cashflow: number
          xirr: number | null
        }
        Insert: {
          avg_nav?: number | null
          computed_at?: string
          duration_months: number
          end_date: string
          fund_id: string
          model_id: string
          number_of_investments: number
          period_window: string
          start_date: string
          strategy_id: string
          total_investment_cashflow: number
          xirr?: number | null
        }
        Update: {
          avg_nav?: number | null
          computed_at?: string
          duration_months?: number
          end_date?: string
          fund_id?: string
          model_id?: string
          number_of_investments?: number
          period_window?: string
          start_date?: string
          strategy_id?: string
          total_investment_cashflow?: number
          xirr?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fund_period_stats_fund_id_fkey"
            columns: ["fund_id"]
            isOneToOne: false
            referencedRelation: "funds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fund_period_stats_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fund_period_stats_strategy_id_fkey"
            columns: ["strategy_id"]
            isOneToOne: false
            referencedRelation: "strategies"
            referencedColumns: ["id"]
          },
        ]
      }
      funds: {
        Row: {
          amc: string | null
          category: string | null
          created_at: string
          id: string
          inception_date: string | null
          isin: string | null
          name: string
        }
        Insert: {
          amc?: string | null
          category?: string | null
          created_at?: string
          id?: string
          inception_date?: string | null
          isin?: string | null
          name: string
        }
        Update: {
          amc?: string | null
          category?: string | null
          created_at?: string
          id?: string
          inception_date?: string | null
          isin?: string | null
          name?: string
        }
        Relationships: []
      }
      models: {
        Row: {
          id: string
          name: string
        }
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      portfolio_funds: {
        Row: {
          fund_name: string
          portfolio_id: string
          weight: number | null
        }
        Insert: {
          fund_name: string
          portfolio_id: string
          weight?: number | null
        }
        Update: {
          fund_name?: string
          portfolio_id?: string
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_funds_portfolio_id_fkey"
            columns: ["portfolio_id"]
            isOneToOne: false
            referencedRelation: "user_portfolios"
            referencedColumns: ["id"]
          },
        ]
      }
      signal_probabilities: {
        Row: {
          dt: string
          extras: Json | null
          fund_id: string
          model_id: string
          p_cheap: number | null
          strategy_id: string
        }
        Insert: {
          dt: string
          extras?: Json | null
          fund_id: string
          model_id: string
          p_cheap?: number | null
          strategy_id: string
        }
        Update: {
          dt?: string
          extras?: Json | null
          fund_id?: string
          model_id?: string
          p_cheap?: number | null
          strategy_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "signal_probabilities_fund_id_fkey"
            columns: ["fund_id"]
            isOneToOne: false
            referencedRelation: "funds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signal_probabilities_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signal_probabilities_strategy_id_fkey"
            columns: ["strategy_id"]
            isOneToOne: false
            referencedRelation: "strategies"
            referencedColumns: ["id"]
          },
        ]
      }
      signals: {
        Row: {
          dt: string
          extras: Json | null
          fund_id: string
          model_id: string
          signal: number | null
          strategy_id: string
        }
        Insert: {
          dt: string
          extras?: Json | null
          fund_id: string
          model_id: string
          signal?: number | null
          strategy_id: string
        }
        Update: {
          dt?: string
          extras?: Json | null
          fund_id?: string
          model_id?: string
          signal?: number | null
          strategy_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "signals_fund_id_fkey"
            columns: ["fund_id"]
            isOneToOne: false
            referencedRelation: "funds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signals_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signals_strategy_id_fkey"
            columns: ["strategy_id"]
            isOneToOne: false
            referencedRelation: "strategies"
            referencedColumns: ["id"]
          },
        ]
      }
      strategies: {
        Row: {
          id: string
          model_id: string
          name: string
        }
        Insert: {
          id?: string
          model_id: string
          name: string
        }
        Update: {
          id?: string
          model_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "strategies_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
        ]
      }
      user_portfolios: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      fund_latest_signal: {
        Row: {
          fund_id: string | null
          model_id: string | null
          signal: number | null
          signal_date: string | null
          strategy_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "signals_fund_id_fkey"
            columns: ["fund_id"]
            isOneToOne: false
            referencedRelation: "funds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signals_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signals_strategy_id_fkey"
            columns: ["strategy_id"]
            isOneToOne: false
            referencedRelation: "strategies"
            referencedColumns: ["id"]
          },
        ]
      }
      ui_base_cashflows: {
        Row: {
          cashflow: number | null
          dt: string | null
          model_name: string | null
          nav: number | null
          scheme: string | null
          strategy_name: string | null
        }
        Insert: {
          cashflow?: never
          dt?: never
          model_name?: never
          nav?: never
          scheme?: string | null
          strategy_name?: never
        }
        Update: {
          cashflow?: never
          dt?: never
          model_name?: never
          nav?: never
          scheme?: string | null
          strategy_name?: never
        }
        Relationships: []
      }
      ui_fund_graphs: {
        Row: {
          end_date: string | null
          kind: string | null
          model_name: string | null
          period_window: string | null
          scheme: string | null
          start_date: string | null
          strategy_name: string | null
          url: string | null
        }
        Insert: {
          end_date?: never
          kind?: string | null
          model_name?: string | null
          period_window?: string | null
          scheme?: string | null
          start_date?: never
          strategy_name?: string | null
          url?: never
        }
        Update: {
          end_date?: never
          kind?: string | null
          model_name?: string | null
          period_window?: string | null
          scheme?: string | null
          start_date?: never
          strategy_name?: string | null
          url?: never
        }
        Relationships: []
      }
      ui_funds: {
        Row: {
          name: string | null
        }
        Relationships: []
      }
      ui_latest_probability: {
        Row: {
          model_name: string | null
          p_cheap: number | null
          prob_date: string | null
          scheme: string | null
          strategy_name: string | null
        }
        Relationships: []
      }
      ui_period_stats: {
        Row: {
          avg_base_nav: number | null
          avg_smart_nav: number | null
          base_capital: number | null
          base_xirr: number | null
          end_date: string | null
          excess_nav: number | null
          excess_xirr: number | null
          model_name: string | null
          period_window: string | null
          scheme: string | null
          smart_capital: number | null
          smart_xirr: number | null
          start_date: string | null
          strategy_name: string | null
        }
        Relationships: []
      }
      ui_probabilities: {
        Row: {
          dt: string | null
          model_name: string | null
          p_cheap: number | null
          scheme: string | null
          strategy_name: string | null
        }
        Relationships: []
      }
      ui_rule_cashflows: {
        Row: {
          cashflow: number | null
          dt: string | null
          model_name: string | null
          nav: number | null
          scheme: string | null
          strategy_name: string | null
        }
        Insert: {
          cashflow?: never
          dt?: never
          model_name?: never
          nav?: never
          scheme?: string | null
          strategy_name?: never
        }
        Update: {
          cashflow?: never
          dt?: never
          model_name?: never
          nav?: never
          scheme?: string | null
          strategy_name?: never
        }
        Relationships: []
      }
    }
    Functions: {
      nav_series: {
        Args: { p_end: string; p_fund_id: string; p_start: string }
        Returns: {
          dt: string
          nav: number
        }[]
      }
      run_etl_for_strategy: {
        Args: { _strategy_sig: string }
        Returns: undefined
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
