import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
    try {
        const supabase = await createClient()
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { imageUrls } = await request.json()

        if (!imageUrls || !Array.isArray(imageUrls)) {
            return NextResponse.json({ error: 'Invalid images' }, { status: 400 })
        }

        // Analysis using Moondream (Very cheap: $0.001 per call)
        // We will check for:
        // 1. Is there a person?
        // 2. What is the shot type (Face, Waist, Full Body)?
        // 3. Quality check.

        const analysisResults = await Promise.all(imageUrls.map(async (url) => {
            const res = await fetch('https://fal.run/fal-ai/moondream/batched', {
                method: 'POST',
                headers: {
                    'Authorization': `Key ${process.env.FAL_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    inputs: [
                        {
                            image_url: url,
                            prompt: "Identify the crop of this person. Is it a 'face' (close up), 'waist' (upper body), or 'full' (entire body including feet)? Also count how many people are in the image. Answer in JSON: { 'type': 'face'|'waist'|'full', 'count': number }"
                        }
                    ]
                })
            });

            const data = await res.json();
            try {
                // Moondream returns text, we parse it or assume it followed instructions
                const text = data.outputs[0].text.toLowerCase();
                const type = text.includes('face') ? 'face' : text.includes('full') ? 'full' : 'waist';
                const count = text.match(/\d+/) ? parseInt(text.match(/\d+/)[0]) : 1;

                return { url, type, count, valid: count === 1 };
            } catch (e) {
                return { url, type: 'waist', count: 1, valid: true };
            }
        }));

        const summary = {
            faceCount: analysisResults.filter(r => r.type === 'face').length,
            waistCount: analysisResults.filter(r => r.type === 'waist').length,
            fullCount: analysisResults.filter(r => r.type === 'full').length,
            invalidCount: analysisResults.filter(r => !r.valid).length,
        };

        return NextResponse.json({ results: analysisResults, summary });

    } catch (error: any) {
        console.error('Analysis API Error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
