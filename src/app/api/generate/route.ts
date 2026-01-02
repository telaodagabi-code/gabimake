import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
    try {
        const supabase = await createClient()
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { prompt, modelId, aspectRatio = '1:1' } = await request.json()

        // SECURITY: Validate and sanitize inputs
        if (!prompt || typeof prompt !== 'string') {
            return NextResponse.json({ error: 'Prompt is required' }, { status: 400 })
        }
        if (!modelId || typeof modelId !== 'string') {
            return NextResponse.json({ error: 'Model ID is required' }, { status: 400 })
        }

        // Sanitize prompt: remove potential injection attempts
        const sanitizedPrompt = prompt
            .substring(0, 500) // Limit length
            .replace(/[<>{}]/g, '') // Remove potentially dangerous chars
            .trim()

        // 1. Check Credits
        const { data: profile } = await supabase
            .from('profiles')
            .select('credits')
            .eq('id', user.id)
            .single()

        if (!profile || profile.credits < 1) {
            return NextResponse.json({ error: 'Insufficient credits' }, { status: 400 })
        }

        // 2. Get Model URL
        const { data: model } = await supabase
            .from('trained_models')
            .select('*')
            .eq('id', modelId)
            .eq('user_id', user.id)
            .eq('status', 'ready')
            .single()

        if (!model) {
            return NextResponse.json({ error: 'Model not found or not ready' }, { status: 404 })
        }

        // 3. Find a reference face for IP-Adapter (Double Lock)
        // We look for any image in the user's training folder
        const { data: trainingFiles } = await supabase.storage
            .from('training-uploads')
            .list(`users/${user.id}`)

        // This is a simplified way to get a reference image
        let referenceImageUrl = '';
        if (trainingFiles && trainingFiles.length > 0) {
            const { data: { publicUrl } } = await supabase.storage
                .from('training-uploads')
                .getPublicUrl(`users/${user.id}/${trainingFiles[0].name}`)
            referenceImageUrl = publicUrl;
        }

        const modelGenSlug = process.env.FAL_MODEL_IMAGE_GEN || 'fal-ai/flux/lora';

        // 4. Call fal.ai with Double Lock (LoRA + IP-Adapter)
        const falResponse = await fetch(`https://fal.run/${modelGenSlug}`, {
            method: 'POST',
            headers: {
                'Authorization': `Key ${process.env.FAL_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                prompt: `A high quality photo of a ${model.trigger_word} person, ${sanitizedPrompt}`,
                image_size: aspectRatio === '1:1' ? 'square_hd' : aspectRatio === '16:9' ? 'landscape_hd' : 'portrait_hd',
                loras: [{ path: model.lora_url, scale: 1.0 }],
                // IP-Adapter for facial consistency (Double Lock)
                ip_adapter_image_url: referenceImageUrl,
                enable_safety_checker: true
            })
        })

        const falData = await falResponse.json()
        if (!falResponse.ok) throw new Error(falData.detail || 'Generation failed')

        let imageUrl = falData.images[0].url

        // 5. Post-Processing: Face Restore (Optional but recommended for full body)
        // Only run if it's a portrait or specified, to save cost/time
        if (aspectRatio === '9:16' || prompt.toLowerCase().includes('body')) {
            const restoreRes = await fetch('https://fal.run/fal-ai/face-restore', {
                method: 'POST',
                headers: {
                    'Authorization': `Key ${process.env.FAL_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ image_url: imageUrl, fidelity: 0.7 })
            });
            const restoreData = await restoreRes.json();
            if (restoreRes.ok) {
                imageUrl = restoreData.image.url;
            }
        }

        // 4. Deduct Credit
        await supabase
            .from('profiles')
            .update({ credits: profile.credits - 1 })
            .eq('id', user.id)

        // 5. Store Generated Asset
        const { data: asset } = await supabase
            .from('generated_assets')
            .insert({
                user_id: user.id,
                model_id: model.id,
                storage_url: imageUrl,
                type: 'image',
                prompt: prompt
            })
            .select()
            .single()

        // 6. Record transaction
        await supabase
            .from('credit_transactions')
            .insert({
                user_id: user.id,
                amount: 1,
                type: 'usage',
                description: 'Image Generation'
            })

        return NextResponse.json({ asset })

    } catch (error: any) {
        console.error('Generation API Error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
