import { createClient, SupabaseClient } from "@supabase/supabase-js";

let _supabase: SupabaseClient | null = null;

function getSupabase(): SupabaseClient {
  if (!_supabase) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      // Return a no-op client that won't crash the build
      // Operations will fail gracefully at runtime
      return createClient("https://placeholder.supabase.co", "placeholder");
    }
    _supabase = createClient(url, key);
  }
  return _supabase;
}

// Store or update user from GitHub OAuth
export async function upsertUser(
  githubId: string,
  username: string,
  avatarUrl: string,
  accessToken: string
) {
  const { data, error } = await getSupabase()
    .from("users")
    .upsert(
      {
        github_id: githubId,
        github_username: username,
        github_avatar_url: avatarUrl,
        access_token_encrypted: accessToken,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "github_id" }
    )
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Get user access token
export async function getUserToken(githubId: string): Promise<string | null> {
  const { data, error } = await getSupabase()
    .from("users")
    .select("access_token_encrypted")
    .eq("github_id", githubId)
    .single();

  if (error || !data) return null;
  return data.access_token_encrypted;
}

// Save or update user preferences (selected repo/branch)
export async function savePreferences(
  userId: string,
  repo: string,
  branch: string
) {
  const { error } = await getSupabase().from("user_preferences").upsert(
    {
      user_id: userId,
      selected_repo: repo,
      selected_branch: branch,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) throw error;
}

// Get user preferences
export async function getPreferences(userId: string) {
  const { data, error } = await getSupabase()
    .from("user_preferences")
    .select("selected_repo, selected_branch")
    .eq("user_id", userId)
    .single();

  if (error || !data) return null;
  return data;
}

// Save conversation session
export async function saveSession(
  sessionId: string,
  userId: string,
  repo: string,
  branch: string,
  mode: string,
  messages: unknown[]
) {
  const { error } = await getSupabase().from("sessions").upsert({
    id: sessionId,
    user_id: userId,
    repo,
    branch,
    mode,
    messages: JSON.stringify(messages),
    updated_at: new Date().toISOString(),
  });

  if (error) throw error;
}

// Load conversation sessions for user
export async function loadSessions(userId: string) {
  const { data, error } = await getSupabase()
    .from("sessions")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(10);

  if (error) return [];
  return data || [];
}
