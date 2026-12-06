
import { supabase } from './supabaseClient'

export async function testSupabase() {
  console.log('Testing Supabase connection...')

  try {
    const { data, error } = await supabase.auth.getUser()

    if (error) {
      if (error.message === 'Auth session missing!') {
        console.log('Supabase responded. No user is logged in yet.')
      } else {
        console.error('Supabase error:', error.message)
      }
      return
    }

    console.log('Supabase responded successfully!')
    console.log('Signed-in user:', data.user?.email)
  } catch (error) {
    console.error('Connection failed:', error.message)
  }
}
