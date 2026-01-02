import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import DashboardV2 from '@/components/DashboardV2'
import { Suspense } from 'react'

export default async function DashboardPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    return (
        <div className="flex-1 bg-slate-950 pt-20">
            <Suspense fallback={<div className="flex h-screen items-center justify-center bg-slate-950" />}>
                <DashboardV2 />
            </Suspense>
        </div>
    )
}
