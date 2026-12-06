
import { supabase } from "./supabaseClient";

export async function getUserRole() {
  try {
    // Get the currently authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) throw authError;

    if (!user) {
      return null;
    }

    // Retrieve the user's role from the profiles table
    const { data, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (error) throw error;

    if (!data || !data.role) {
      throw new Error("Your account profile or role could not be found.");
    }

    return String(data.role).trim().toLowerCase();

  } catch (error) {
    console.error("Error loading user role:", error);
    throw error;
  }
}
