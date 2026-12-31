export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      access_grants: {
        Row: {
          id: string
          user_id: string
          toolkit_id: string
          grant_reason: string
          granted_at: string
          expires_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          toolkit_id: string
          grant_reason: string
          granted_at?: string
          expires_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          toolkit_id?: string
          grant_reason?: string
          granted_at?: string
          expires_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "access_grants_toolkit_id_fkey"
            columns: ["toolkit_id"]
            isOneToOne: false
            referencedRelation: "toolkits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_grants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      audit_logs: {
        Row: {
          id: number
          actor_id: string | null
          action: string
          entity: string
          entity_id: string | null
          details: Json
          created_at: string
        }
        Insert: {
          id?: number
          actor_id?: string | null
          action: string
          entity: string
          entity_id?: string | null
          details?: Json
          created_at?: string
        }
        Update: {
          id?: number
          actor_id?: string | null
          action?: string
          entity?: string
          entity_id?: string | null
          details?: Json
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      download_logs: {
        Row: {
          id: string
          user_id: string
          resource_id: string
          downloaded_at: string
        }
        Insert: {
          id?: string
          user_id: string
          resource_id: string
          downloaded_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          resource_id?: string
          downloaded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "download_logs_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "download_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      learning_quizzes: {
        Row: {
          id: string
          toolkit_id: string
          questions: Json
          passing_score: number
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          toolkit_id: string
          questions?: Json
          passing_score?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          toolkit_id?: string
          questions?: Json
          passing_score?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_quizzes_toolkit_id_fkey"
            columns: ["toolkit_id"]
            isOneToOne: false
            referencedRelation: "toolkits"
            referencedColumns: ["id"]
          }
        ]
      }
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          role: string
          account_status: string
          email_updates: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          role?: string
          account_status?: string
          email_updates?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          role?: string
          account_status?: string
          email_updates?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey"
            columns: ["id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      quiz_attempts: {
        Row: {
          id: string
          user_id: string
          quiz_id: string
          score: number
          passed: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          quiz_id: string
          score: number
          passed: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          quiz_id?: string
          score?: number
          passed?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "learning_quizzes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      resources: {
        Row: {
          id: string
          toolkit_id: string
          title: string
          description: string
          preview_points: string[]
          thumbnail_url: string | null
          file_path: string
          file_type: string
          file_size: number
          category: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          toolkit_id: string
          title: string
          description?: string
          preview_points?: string[]
          thumbnail_url?: string | null
          file_path: string
          file_type: string
          file_size: number
          category: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          toolkit_id?: string
          title?: string
          description?: string
          preview_points?: string[]
          thumbnail_url?: string | null
          file_path?: string
          file_type?: string
          file_size?: number
          category?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "resources_toolkit_id_fkey"
            columns: ["toolkit_id"]
            isOneToOne: false
            referencedRelation: "toolkits"
            referencedColumns: ["id"]
          }
        ]
      }
      toolkit_view_counts: {
        Row: {
          toolkit_id: string
          day: string
          views: number
        }
        Insert: {
          toolkit_id: string
          day?: string
          views?: number
        }
        Update: {
          toolkit_id?: string
          day?: string
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "toolkit_view_counts_toolkit_id_fkey"
            columns: ["toolkit_id"]
            isOneToOne: false
            referencedRelation: "toolkits"
            referencedColumns: ["id"]
          }
        ]
      }
      toolkits: {
        Row: {
          id: string
          title: string
          slug: string
          description: string
          video_id: string | null
          unlock_rule: string
          is_published: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          slug: string
          description?: string
          video_id?: string | null
          unlock_rule?: string
          is_published?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          slug?: string
          description?: string
          video_id?: string | null
          unlock_rule?: string
          is_published?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "toolkits_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "youtube_videos"
            referencedColumns: ["id"]
          }
        ]
      }
      watch_progress: {
        Row: {
          id: string
          user_id: string
          video_id: string
          watched_ranges: string
          valid_watched_seconds: number
          progress_percentage: number
          last_position_seconds: number
          milestone_completed: boolean
          milestone_completed_at: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          video_id: string
          watched_ranges?: string
          valid_watched_seconds?: number
          progress_percentage?: number
          last_position_seconds?: number
          milestone_completed?: boolean
          milestone_completed_at?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          video_id?: string
          watched_ranges?: string
          valid_watched_seconds?: number
          progress_percentage?: number
          last_position_seconds?: number
          milestone_completed?: boolean
          milestone_completed_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "watch_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "watch_progress_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "youtube_videos"
            referencedColumns: ["id"]
          }
        ]
      }
      watch_sessions: {
        Row: {
          id: string
          user_id: string
          video_id: string
          started_at: string
          last_heartbeat_at: string
          session_status: string
          last_position_seconds: number
          credited_seconds: number
          rejected_heartbeats: number
        }
        Insert: {
          id?: string
          user_id: string
          video_id: string
          started_at?: string
          last_heartbeat_at?: string
          session_status?: string
          last_position_seconds?: number
          credited_seconds?: number
          rejected_heartbeats?: number
        }
        Update: {
          id?: string
          user_id?: string
          video_id?: string
          started_at?: string
          last_heartbeat_at?: string
          session_status?: string
          last_position_seconds?: number
          credited_seconds?: number
          rejected_heartbeats?: number
        }
        Relationships: [
          {
            foreignKeyName: "watch_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "watch_sessions_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "youtube_videos"
            referencedColumns: ["id"]
          }
        ]
      }
      youtube_videos: {
        Row: {
          id: string
          youtube_video_id: string
          title: string
          description: string
          thumbnail_url: string | null
          duration_seconds: number
          is_published: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          youtube_video_id: string
          title: string
          description?: string
          thumbnail_url?: string | null
          duration_seconds: number
          is_published?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          youtube_video_id?: string
          title?: string
          description?: string
          thumbnail_url?: string | null
          duration_seconds?: number
          is_published?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_metrics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      authorize_download: {
        Args: { p_user: string; p_resource: string }
        Returns: Json
      }
      check_toolkit_access: {
        Args: { p_toolkit: string }
        Returns: boolean
      }
      consume_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      count_toolkit_view: {
        Args: { p_slug: string }
        Returns: string
      }
      get_toolkit_quiz: {
        Args: { p_toolkit: string }
        Returns: Json
      }
      is_active_user: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      oauth_token_delete: {
        Args: { p_user: string; p_provider: string }
        Returns: string
      }
      oauth_token_get: {
        Args: { p_user: string; p_provider: string }
        Returns: string
      }
      oauth_token_save: {
        Args: { p_user: string; p_provider: string; p_token: string }
        Returns: string
      }
      record_watch_heartbeat: {
        Args: { p_video: string; p_session: string; p_position: number; p_playing: boolean; p_rate: number }
        Returns: Json
      }
      submit_quiz: {
        Args: { p_quiz: string; p_answers: number[] }
        Returns: Json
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
