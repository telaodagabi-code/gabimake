import { createClient } from '@/utils/supabase/server'

export async function syncProfile() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return null

    // Check if profile exists
    const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

    if (error || !profile) {
        // Insert new profile
        const { data: newProfile, error: insertError } = await supabase
            .from('profiles')
            .insert([
                {
                    id: user.id,
                    email: user.email,
                    credits: 0,
                    consent_accepted: false
                }
            ])
            .select()
            .single()

        if (insertError) {
            console.error('Error syncing profile:', insertError)
        }
        return newProfile
    }

    return profile
}
