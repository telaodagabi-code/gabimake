'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export async function login(formData: FormData) {
    const supabase = await createClient()

    const email = formData.get('email') as string
    const password = formData.get('password') as string

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
    })

    if (error) {
        return redirect('/login?error=' + encodeURIComponent(error.message))
    }

    revalidatePath('/', 'layout')
    redirect('/')
}

export async function signup(formData: FormData) {
    const supabase = await createClient()

    const email = formData.get('email') as string
    const confirmEmail = formData.get('confirmEmail') as string
    const password = formData.get('password') as string
    const confirmPassword = formData.get('confirmPassword') as string

    // 1. Basic Validation
    if (!email || !password) {
        return redirect('/signup?error=' + encodeURIComponent('Missing fields.'))
    }

    if (email !== confirmEmail) {
        return redirect('/signup?error=' + encodeURIComponent('Emails do not match.'))
    }

    if (password !== confirmPassword) {
        return redirect('/signup?error=' + encodeURIComponent('Passwords do not match.'))
    }

    // 2. Password Strength Check (Security Reinforcement)
    if (password.length < 6) {
        return redirect('/signup?error=' + encodeURIComponent('Password must be at least 6 characters.'))
    }

    // 3. Auth SignUp
    // The profile creation is now handled by a Database Trigger for maximum security.
    const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
        },
    })

    if (error) {
        return redirect('/signup?error=' + encodeURIComponent(error.message))
    }

    revalidatePath('/', 'layout')
    redirect('/login?message=Check your email to confirm your registration.')
}

export async function signOut() {
    const supabase = await createClient()
    await supabase.auth.signOut()
    revalidatePath('/', 'layout')
    redirect('/login')
}

export async function deleteUserAccount() {
    const supabase = await createClient()

    // 1. Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Not authenticated' }

    // 2. Call the secure RPC function to delete the user from auth.users
    // This will trigger a cascade delete of the profile and all related data
    const { error: deleteError } = await supabase.rpc('delete_own_user')

    if (deleteError) {
        console.error('Delete User Error:', deleteError)
        return { error: 'Failed to purge account data' }
    }

    // 3. Sign out to clear any remaining local state/cookies
    await supabase.auth.signOut()

    revalidatePath('/', 'layout')
    return { success: true }
}
