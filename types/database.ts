export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
        };
      };
      routes: {
        Row: {
          id: string;
          pickup_label: string;
          pickup_lat: number;
          pickup_lng: number;
          drop_label: string;
          drop_lat: number;
          drop_lng: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          pickup_label: string;
          pickup_lat: number;
          pickup_lng: number;
          drop_label: string;
          drop_lat: number;
          drop_lng: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          pickup_label?: string;
          pickup_lat?: number;
          pickup_lng?: number;
          drop_label?: string;
          drop_lat?: number;
          drop_lng?: number;
          created_at?: string;
        };
      };
      fare_reports: {
        Row: {
          id: string;
          route_id: string;
          provider: string;
          vehicle_type: string;
          fare_inr: number;
          reported_by: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          route_id: string;
          provider: string;
          vehicle_type: string;
          fare_inr: number;
          reported_by?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          route_id?: string;
          provider?: string;
          vehicle_type?: string;
          fare_inr?: number;
          reported_by?: string | null;
          notes?: string | null;
          created_at?: string;
        };
      };
      saved_routes: {
        Row: {
          id: string;
          user_id: string;
          route_id: string;
          nickname: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          route_id: string;
          nickname: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          route_id?: string;
          nickname?: string;
          created_at?: string;
        };
      };
      search_history: {
        Row: {
          id: string;
          user_id: string;
          route_id: string;
          searched_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          route_id: string;
          searched_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          route_id?: string;
          searched_at?: string;
        };
      };
    };
  };
}
