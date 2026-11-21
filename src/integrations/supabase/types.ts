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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      beneficio_movs: {
        Row: {
          beneficio: string
          created_at: string
          data: string
          descricao: string
          id: string
          tipo: string
          user_id: string
          valor: number
        }
        Insert: {
          beneficio?: string
          created_at?: string
          data?: string
          descricao?: string
          id?: string
          tipo?: string
          user_id?: string
          valor?: number
        }
        Update: {
          beneficio?: string
          created_at?: string
          data?: string
          descricao?: string
          id?: string
          tipo?: string
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
      categorias: {
        Row: {
          classificacao: string
          id: string
          limite: number
          nome: string
          user_id: string
        }
        Insert: {
          classificacao?: string
          id?: string
          limite?: number
          nome: string
          user_id?: string
        }
        Update: {
          classificacao?: string
          id?: string
          limite?: number
          nome?: string
          user_id?: string
        }
        Relationships: []
      }
      controle_acoes: {
        Row: {
          chave: string
          id: string
          mes: string
          texto: string
          updated_at: string
          user_id: string
        }
        Insert: {
          chave: string
          id?: string
          mes: string
          texto?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          chave?: string
          id?: string
          mes?: string
          texto?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      dividas: {
        Row: {
          created_at: string
          descricao: string
          id: string
          pagamento: number
          saldo: number
          taxa: number
          user_id: string
        }
        Insert: {
          created_at?: string
          descricao?: string
          id?: string
          pagamento?: number
          saldo?: number
          taxa?: number
          user_id?: string
        }
        Update: {
          created_at?: string
          descricao?: string
          id?: string
          pagamento?: number
          saldo?: number
          taxa?: number
          user_id?: string
        }
        Relationships: []
      }
      fixas: {
        Row: {
          categoria: string
          classificacao: string
          created_at: string
          fim: string | null
          id: string
          inicio: string | null
          item: string
          obs: string
          user_id: string
          valor: number
        }
        Insert: {
          categoria?: string
          classificacao?: string
          created_at?: string
          fim?: string | null
          id?: string
          inicio?: string | null
          item?: string
          obs?: string
          user_id?: string
          valor?: number
        }
        Update: {
          categoria?: string
          classificacao?: string
          created_at?: string
          fim?: string | null
          id?: string
          inicio?: string | null
          item?: string
          obs?: string
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
      lancamentos: {
        Row: {
          bloco: string
          categoria: string
          classificacao: string
          created_at: string
          data: string
          descricao: string
          id: string
          obs: string
          user_id: string
          valor: number
        }
        Insert: {
          bloco?: string
          categoria?: string
          classificacao?: string
          created_at?: string
          data: string
          descricao?: string
          id?: string
          obs?: string
          user_id?: string
          valor?: number
        }
        Update: {
          bloco?: string
          categoria?: string
          classificacao?: string
          created_at?: string
          data?: string
          descricao?: string
          id?: string
          obs?: string
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
      metas: {
        Row: {
          alvo: number
          aporte: number
          cor: string
          created_at: string
          criada: string
          icone: string
          id: string
          inicial: number
          nome: string
          prazo: string | null
          taxa: number
          user_id: string
        }
        Insert: {
          alvo?: number
          aporte?: number
          cor?: string
          created_at?: string
          criada?: string
          icone?: string
          id?: string
          inicial?: number
          nome?: string
          prazo?: string | null
          taxa?: number
          user_id?: string
        }
        Update: {
          alvo?: number
          aporte?: number
          cor?: string
          created_at?: string
          criada?: string
          icone?: string
          id?: string
          inicial?: number
          nome?: string
          prazo?: string | null
          taxa?: number
          user_id?: string
        }
        Relationships: []
      }
      movimentos: {
        Row: {
          created_at: string
          data: string
          id: string
          meta_id: string
          obs: string
          tipo: string
          user_id: string
          valor: number
        }
        Insert: {
          created_at?: string
          data: string
          id?: string
          meta_id: string
          obs?: string
          tipo?: string
          user_id?: string
          valor?: number
        }
        Update: {
          created_at?: string
          data?: string
          id?: string
          meta_id?: string
          obs?: string
          tipo?: string
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "movimentos_meta_id_fkey"
            columns: ["meta_id"]
            isOneToOne: false
            referencedRelation: "metas"
            referencedColumns: ["id"]
          },
        ]
      }
      notas: {
        Row: {
          atualizada: string
          conteudo: string
          cor: string | null
          fixada: boolean
          id: string
          titulo: string
          user_id: string
        }
        Insert: {
          atualizada?: string
          conteudo?: string
          cor?: string | null
          fixada?: boolean
          id?: string
          titulo?: string
          user_id?: string
        }
        Update: {
          atualizada?: string
          conteudo?: string
          cor?: string | null
          fixada?: boolean
          id?: string
          titulo?: string
          user_id?: string
        }
        Relationships: []
      }
      parcelados: {
        Row: {
          categoria: string
          classificacao: string
          created_at: string
          id: string
          item: string
          primeira: string
          taxa: number
          total: number
          user_id: string
          valor: number
        }
        Insert: {
          categoria?: string
          classificacao?: string
          created_at?: string
          id?: string
          item?: string
          primeira: string
          taxa?: number
          total?: number
          user_id?: string
          valor?: number
        }
        Update: {
          categoria?: string
          classificacao?: string
          created_at?: string
          id?: string
          item?: string
          primeira?: string
          taxa?: number
          total?: number
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
      preferencias: {
        Row: {
          boas_vindas: boolean
          divisao: Json
          divisao_mensal: Json
          familia: string
          fat_projetado: number
          tema: string
          teto_comprometimento: number
          teto_variaveis: number
          updated_at: string
          user_id: string
          var_projetado: number
        }
        Insert: {
          boas_vindas?: boolean
          divisao?: Json
          divisao_mensal?: Json
          familia?: string
          fat_projetado?: number
          tema?: string
          teto_comprometimento?: number
          teto_variaveis?: number
          updated_at?: string
          user_id?: string
          var_projetado?: number
        }
        Update: {
          boas_vindas?: boolean
          divisao?: Json
          divisao_mensal?: Json
          familia?: string
          fat_projetado?: number
          tema?: string
          teto_comprometimento?: number
          teto_variaveis?: number
          updated_at?: string
          user_id?: string
          var_projetado?: number
        }
        Relationships: []
      }
      rendas: {
        Row: {
          created_at: string
          id: string
          mes: string | null
          nome: string
          tipo: string
          user_id: string
          valor: number
        }
        Insert: {
          created_at?: string
          id?: string
          mes?: string | null
          nome?: string
          tipo?: string
          user_id?: string
          valor?: number
        }
        Update: {
          created_at?: string
          id?: string
          mes?: string | null
          nome?: string
          tipo?: string
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
