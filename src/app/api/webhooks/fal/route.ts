import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
    try {
        const supabase = await createClient()
        const body = await request.json()

        console.log('FAL Webhook received:', body)

        const requestId = body.request_id
        const status = body.status
        const loraUrl = body.diffusers_lora_file?.url

        if (!requestId) {
            return NextResponse.json({ error: 'Missing request_id' }, { status: 400 })
        }

        if (status === 'COMPLETED' && loraUrl) {
            // Update the model status to ready
            const { error: updateError } = await supabase
                .from('trained_models')
                .update({
                    status: 'ready',
                    lora_url: loraUrl
                })
                .eq('fal_request_id', requestId)

            if (updateError) throw updateError

            console.log('Model updated to READY for request:', requestId)
        } else if (status === 'FAILED') {
            await supabase
                .from('trained_models')
                .update({ status: 'failed' })
                .eq('fal_request_id', requestId)

            console.error('Model training FAILED for request:', requestId)
        }

        return NextResponse.json({ received: true })

    } catch (error: any) {
        console.error('Webhook Error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
