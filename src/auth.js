
import { supabase } from "./supabaseClient";

export async function signUpCustomer(email, password) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error) throw error;
  return data;
}

export async function signInCustomer(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
}

export async function signOutCustomer() {
  const { error } = await supabase.auth.signOut();

  if (error) throw error;
}

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;
  return data.user;
}

// Send a password recovery email
export async function requestPasswordReset(email) {
  const { data, error } = await supabase.auth.resetPasswordForEmail(
    email,
    {
      redirectTo: "http://localhost:5174",
    }
  );

  if (error) throw error;
  return data;
}

// Save the new password after opening a valid recovery link
export async function updatePassword(newPassword) {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) throw error;
  return data;
}
