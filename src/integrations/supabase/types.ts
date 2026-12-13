export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      card_reviews: {
        Row: {
          card_id: string;
          created_at: string;
          due_at: string;
          id: string;
          rating: number;
          user_id: string;
        };
        Insert: {
          card_id: string;
          created_at?: string;
          due_at: string;
          id?: string;
          rating: number;
          user_id: string;
        };
        Update: {
          card_id?: string;
          created_at?: string;
          due_at?: string;
          id?: string;
          rating?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "card_reviews_card_id_fkey";
            columns: ["card_id"];
            isOneToOne: false;
            referencedRelation: "review_cards";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "card_reviews_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      edital_items: {
        Row: {
          block_name: string;
          created_at: string;
          display_order: number;
          edital_id: string;
          id: string;
          subject_code: string;
          subject_name: string;
          subtopic_title: string | null;
          topic_code: string;
          topic_title: string;
          weight_priority: number;
        };
        Insert: {
          block_name: string;
          created_at?: string;
          display_order: number;
          edital_id: string;
          id?: string;
          subject_code: string;
          subject_name: string;
          subtopic_title?: string | null;
          topic_code: string;
          topic_title: string;
          weight_priority?: number;
        };
        Update: {
          block_name?: string;
          created_at?: string;
          display_order?: number;
          edital_id?: string;
          id?: string;
          subject_code?: string;
          subject_name?: string;
          subtopic_title?: string | null;
          topic_code?: string;
          topic_title?: string;
          weight_priority?: number;
        };
        Relationships: [
          {
            foreignKeyName: "edital_items_edital_id_fkey";
            columns: ["edital_id"];
            isOneToOne: false;
            referencedRelation: "edital_references";
            referencedColumns: ["id"];
          },
        ];
      };
      edital_references: {
        Row: {
          board: string;
          code: string;
          created_at: string;
          cycle_type: string;
          disclaimer: string;
          id: string;
          institution: string;
          is_historical_reference: boolean;
          title: string;
          year: number;
        };
        Insert: {
          board: string;
          code: string;
          created_at?: string;
          cycle_type?: string;
          disclaimer: string;
          id?: string;
          institution: string;
          is_historical_reference?: boolean;
          title: string;
          year: number;
        };
        Update: {
          board?: string;
          code?: string;
          created_at?: string;
          cycle_type?: string;
          disclaimer?: string;
          id?: string;
          institution?: string;
          is_historical_reference?: boolean;
          title?: string;
          year?: number;
        };
        Relationships: [];
      };
      error_notebook: {
        Row: {
          cause: string;
          correction: string;
          description: string;
          edital_code: string;
          id: string;
          last_error_at: string;
          occurrences: number;
          question_id: string | null;
          reference: string;
          resolved: boolean;
          subject: string;
          topic: string;
          user_id: string;
        };
        Insert: {
          cause?: string;
          correction?: string;
          description: string;
          edital_code?: string;
          id?: string;
          last_error_at?: string;
          occurrences?: number;
          question_id?: string | null;
          reference?: string;
          resolved?: boolean;
          subject: string;
          topic?: string;
          user_id: string;
        };
        Update: {
          cause?: string;
          correction?: string;
          description?: string;
          edital_code?: string;
          id?: string;
          last_error_at?: string;
          occurrences?: number;
          question_id?: string | null;
          reference?: string;
          resolved?: boolean;
          subject?: string;
          topic?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "error_notebook_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "practice_questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "error_notebook_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      essay_attempts: {
        Row: {
          body: string;
          created_at: string;
          duration_seconds: number;
          id: string;
          rubric: Json;
          theme_id: string;
          theme_title: string;
          updated_at: string;
          user_id: string;
          word_count: number;
        };
        Insert: {
          body: string;
          created_at?: string;
          duration_seconds?: number;
          id?: string;
          rubric?: Json;
          theme_id: string;
          theme_title: string;
          updated_at?: string;
          user_id: string;
          word_count?: number;
        };
        Update: {
          body?: string;
          created_at?: string;
          duration_seconds?: number;
          id?: string;
          rubric?: Json;
          theme_id?: string;
          theme_title?: string;
          updated_at?: string;
          user_id?: string;
          word_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: "essay_attempts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      practice_questions: {
        Row: {
          answer_key_version: number;
          board: string;
          correct_index: number;
          created_at: string;
          created_by: string | null;
          difficulty: string;
          edital_code: string;
          edital_item_id: string | null;
          editorial_status: string;
          exam_year: number | null;
          explanation: string;
          id: string;
          license_name: string | null;
          options: string[];
          origin_type: string;
          prompt: string;
          question_type: string;
          retired_at: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          rights: string;
          rights_evidence: string | null;
          source: string;
          source_url: string | null;
          subject: string;
          tags: string[];
          topic: string;
          updated_at: string;
          user_id: string | null;
        };
        Insert: {
          answer_key_version?: number;
          board?: string;
          correct_index: number;
          created_at?: string;
          created_by?: string | null;
          difficulty?: string;
          edital_code?: string;
          edital_item_id?: string | null;
          editorial_status?: string;
          exam_year?: number | null;
          explanation?: string;
          id?: string;
          license_name?: string | null;
          options: string[];
          origin_type?: string;
          prompt: string;
          question_type?: string;
          retired_at?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          rights: string;
          rights_evidence?: string | null;
          source: string;
          source_url?: string | null;
          subject: string;
          tags?: string[];
          topic?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          answer_key_version?: number;
          board?: string;
          correct_index?: number;
          created_at?: string;
          created_by?: string | null;
          difficulty?: string;
          edital_code?: string;
          edital_item_id?: string | null;
          editorial_status?: string;
          exam_year?: number | null;
          explanation?: string;
          id?: string;
          license_name?: string | null;
          options?: string[];
          origin_type?: string;
          prompt?: string;
          question_type?: string;
          retired_at?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          rights?: string;
          rights_evidence?: string | null;
          source?: string;
          source_url?: string | null;
          subject?: string;
          tags?: string[];
          topic?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "practice_questions_edital_item_id_fkey";
            columns: ["edital_item_id"];
            isOneToOne: false;
            referencedRelation: "edital_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "practice_questions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          active_edital_code: string;
          available_days: string[];
          avatar_url: string | null;
          created_at: string;
          email: string | null;
          exam_date: string | null;
          experience_level: string;
          full_name: string | null;
          id: string;
          initial_strategy: Json | null;
          objective: string | null;
          onboarding_completed: boolean;
          preparation_phase: string;
          previous_exams_count: number;
          privacy_consent_at: string | null;
          review_daily_limit: number;
          review_max_interval: number;
          review_retention: number;
          strong_subjects: string[];
          study_mode: string;
          target_exam: string;
          theme_preference: string;
          updated_at: string;
          weak_subjects: string[];
          weekly_hours_goal: number;
        };
        Insert: {
          active_edital_code?: string;
          available_days?: string[];
          avatar_url?: string | null;
          created_at?: string;
          email?: string | null;
          exam_date?: string | null;
          experience_level?: string;
          full_name?: string | null;
          id: string;
          initial_strategy?: Json | null;
          objective?: string | null;
          onboarding_completed?: boolean;
          preparation_phase?: string;
          previous_exams_count?: number;
          privacy_consent_at?: string | null;
          review_daily_limit?: number;
          review_max_interval?: number;
          review_retention?: number;
          strong_subjects?: string[];
          study_mode?: string;
          target_exam?: string;
          theme_preference?: string;
          updated_at?: string;
          weak_subjects?: string[];
          weekly_hours_goal?: number;
        };
        Update: {
          active_edital_code?: string;
          available_days?: string[];
          avatar_url?: string | null;
          created_at?: string;
          email?: string | null;
          exam_date?: string | null;
          experience_level?: string;
          full_name?: string | null;
          id?: string;
          initial_strategy?: Json | null;
          objective?: string | null;
          onboarding_completed?: boolean;
          preparation_phase?: string;
          previous_exams_count?: number;
          privacy_consent_at?: string | null;
          review_daily_limit?: number;
          review_max_interval?: number;
          review_retention?: number;
          strong_subjects?: string[];
          study_mode?: string;
          target_exam?: string;
          theme_preference?: string;
          updated_at?: string;
          weak_subjects?: string[];
          weekly_hours_goal?: number;
        };
        Relationships: [];
      };
      question_attempts: {
        Row: {
          answer_key_version_id: string | null;
          confidence: number | null;
          created_at: string;
          duration_seconds: number;
          id: string;
          is_correct: boolean;
          question_id: string;
          selected_index: number;
          user_id: string;
        };
        Insert: {
          answer_key_version_id?: string | null;
          confidence?: number | null;
          created_at?: string;
          duration_seconds?: number;
          id: string;
          is_correct: boolean;
          question_id: string;
          selected_index: number;
          user_id: string;
        };
        Update: {
          answer_key_version_id?: string | null;
          confidence?: number | null;
          created_at?: string;
          duration_seconds?: number;
          id?: string;
          is_correct?: boolean;
          question_id?: string;
          selected_index?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "question_attempts_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "practice_questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_attempts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      question_favorites: {
        Row: {
          question_id: string;
          user_id: string;
        };
        Insert: {
          question_id: string;
          user_id: string;
        };
        Update: {
          question_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "question_favorites_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "practice_questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_favorites_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      review_cards: {
        Row: {
          back: string;
          created_at: string;
          due_at: string;
          favorite: boolean;
          front: string;
          fsrs_card: Json | null;
          id: string;
          question_id: string | null;
          subject: string;
          tags: string[];
          topic: string;
          user_id: string;
          version: number;
        };
        Insert: {
          back: string;
          created_at?: string;
          due_at?: string;
          favorite?: boolean;
          front: string;
          fsrs_card?: Json | null;
          id?: string;
          question_id?: string | null;
          subject: string;
          tags?: string[];
          topic?: string;
          user_id: string;
          version?: number;
        };
        Update: {
          back?: string;
          created_at?: string;
          due_at?: string;
          favorite?: boolean;
          front?: string;
          fsrs_card?: Json | null;
          id?: string;
          question_id?: string | null;
          subject?: string;
          tags?: string[];
          topic?: string;
          user_id?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "review_cards_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "practice_questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_cards_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      study_sessions: {
        Row: {
          created_at: string;
          duration_minutes: number;
          edital_item_id: string | null;
          id: string;
          notes: string | null;
          questions_answered: number;
          questions_correct: number;
          session_type: string;
          studied_at: string;
          subject_name: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          duration_minutes: number;
          edital_item_id?: string | null;
          id?: string;
          notes?: string | null;
          questions_answered?: number;
          questions_correct?: number;
          session_type?: string;
          studied_at?: string;
          subject_name: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          duration_minutes?: number;
          edital_item_id?: string | null;
          id?: string;
          notes?: string | null;
          questions_answered?: number;
          questions_correct?: number;
          session_type?: string;
          studied_at?: string;
          subject_name?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "study_sessions_edital_item_id_fkey";
            columns: ["edital_item_id"];
            isOneToOne: false;
            referencedRelation: "edital_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "study_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_edital_progress: {
        Row: {
          created_at: string;
          edital_item_id: string;
          id: string;
          last_studied_at: string | null;
          material_reference: string | null;
          next_review_at: string | null;
          notes: string | null;
          priority_override: string | null;
          questions_answered: number;
          questions_correct: number;
          revisions_count: number;
          status: string;
          study_minutes: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          edital_item_id: string;
          id?: string;
          last_studied_at?: string | null;
          material_reference?: string | null;
          next_review_at?: string | null;
          notes?: string | null;
          priority_override?: string | null;
          questions_answered?: number;
          questions_correct?: number;
          revisions_count?: number;
          status?: string;
          study_minutes?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          edital_item_id?: string;
          id?: string;
          last_studied_at?: string | null;
          material_reference?: string | null;
          next_review_at?: string | null;
          notes?: string | null;
          priority_override?: string | null;
          questions_answered?: number;
          questions_correct?: number;
          revisions_count?: number;
          status?: string;
          study_minutes?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_edital_progress_edital_item_id_fkey";
            columns: ["edital_item_id"];
            isOneToOne: false;
            referencedRelation: "edital_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_edital_progress_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      ensure_practice_question_starters: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      list_practice_questions_page: {
        Args: {
          p_board?: string;
          p_difficulty?: string;
          p_edital_code?: string;
          p_exam_year?: number;
          p_page?: number;
          p_page_size?: number;
          p_question_type?: string;
          p_search?: string;
          p_status?: string;
          p_subject?: string;
        };
        Returns: Json;
      };
      get_pedagogy_metrics: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      get_exam_sheet_overview: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      get_exam_answer_sheet_status: {
        Args: { p_session: string };
        Returns: Json;
      };
      submit_exam_answer_sheet: {
        Args: {
          p_answers: Json;
          p_attempt: string;
          p_booklets: string[];
          p_seconds: number;
          p_session: string;
        };
        Returns: Json;
      };
      get_exam_editorial_overview: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      get_answer_key_version_items: {
        Args: { p_version: string };
        Returns: Json;
      };
      draft_answer_key_version: {
        Args: { p_booklet: string; p_items: Json; p_notes: string; p_session: string };
        Returns: Json;
      };
      publish_answer_key_version: {
        Args: { p_version: string };
        Returns: Json;
      };
      import_exam_source_registry: {
        Args: { p_registry: Json };
        Returns: Json;
      };
      complete_card_review: {
        Args: {
          p_card: string;
          p_due: string;
          p_rating: number;
          p_state: Json;
          p_version: number;
        };
        Returns: boolean;
      };
      list_editorial_questions: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      reveal_practice_answer: {
        Args: {
          p_attempt: string;
          p_question: string;
        };
        Returns: Json;
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      submit_practice_answer: {
        Args: {
          p_attempt: string;
          p_confidence: number;
          p_question: string;
          p_seconds: number;
          p_selected: number;
        };
        Returns: Json;
      };
      submit_practice_response: {
        Args: {
          p_attempt: string;
          p_confidence?: number;
          p_question: string;
          p_seconds: number;
          p_selected: number;
        };
        Returns: Json;
      };
    };
    Enums: {
      app_role: "admin" | "moderator" | "user";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const;
