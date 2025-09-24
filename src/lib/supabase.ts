import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://gmtisvpioafhldbxhbcy.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdtdGlzdnBpb2FmaGxkYnhoYmN5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg1NjU2NDQsImV4cCI6MjA3NDE0MTY0NH0.FRyNgDbhpk-zRd5iMw1nG4hcweuClyoGZgm-dsoG-lw';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  }
});