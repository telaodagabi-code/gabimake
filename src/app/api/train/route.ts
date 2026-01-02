import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
    try {
        const supabase = await createClient()
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // 1. Check Credits
        const { data: profile } = await supabase
            .from('profiles')
            .select('credits')
            .eq('id', user.id)
            .single()

        if (!profile || profile.credits < 50) {
            return NextResponse.json({ error: 'Insufficient credits' }, { status: 400 })
        }

        // 2. Get latest zip upload from storage
        // In a real app, you might pass the path in the request.
        // For now, we assume the ZIP was just uploaded to users/{id}/...
        const { data: files } = await supabase.storage
            .from('training-uploads')
            .list(`users/${user.id}`)

        if (!files || files.length === 0) {
            return NextResponse.json({ error: 'No training data found' }, { status: 400 })
        }

        const latestZip = files.sort((a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )[0]

        const { data: { publicUrl } } = await supabase.storage
            .from('training-uploads')
            .getPublicUrl(`users/${user.id}/${latestZip.name}`)

        // 3. Call fal.ai for training
        const modelSlug = process.env.FAL_MODEL_TRAINING || 'fal-ai/flux-lora-fast-training';
        const triggerWord = 'shwx'; // A unique but effective trigger

        const falResponse = await fetch(`https://fal.run/${modelSlug}`, {
            method: 'POST',
            headers: {
                'Authorization': `Key ${process.env.FAL_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                images_data_url: publicUrl,
                steps: 1000,
                trigger_word: triggerWord,
                // We use 'shwx person' as the concept to lock the identity to the person class
                instance_prompt: `${triggerWord} person`,
                webhook_url: `${process.env.NEXT_PUBLIC_SITE_URL}/api/webhooks/fal`
            })
        })

        const falData = await falResponse.json()
        if (!falResponse.ok) {
            console.error('Fal training error:', falData)
            throw new Error(falData.detail || 'Fal training failed')
        }

        // 4. Deduct Credits
        await supabase
            .from('profiles')
            .update({ credits: profile.credits - 50 })
            .eq('id', user.id)

        // 5. Create record in trained_models
        await supabase
            .from('trained_models')
            .insert({
                user_id: user.id,
                fal_request_id: falData.request_id,
                status: 'training',
                trigger_word: triggerWord,
                model_type: 'flux-lora'
            })

        // 6. Record transaction
        await supabase
            .from('credit_transactions')
            .insert({
                user_id: user.id,
                amount: 50,
                type: 'usage',
                description: 'Model Training'
            })

        return NextResponse.json({
            message: 'Training started',
            request_id: falData.request_id
        })

    } catch (error: any) {
        console.error('Training API Error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
