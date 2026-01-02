import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'
import JSZip from 'jszip'

export async function POST(request: Request) {
    try {
        const supabase = await createClient()
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            return NextResponse.json(
                { error: 'Unauthorized', redirect: '/login' },
                { status: 401 }
            )
        }

        const formData = await request.formData()
        const files = formData.getAll('files') as File[]

        if (!files || files.length === 0) {
            return NextResponse.json(
                { error: 'No files provided' },
                { status: 400 }
            )
        }

        // Create ZIP using JSZip
        const zip = new JSZip()

        for (let i = 0; i < files.length; i++) {
            const file = files[i]
            const buffer = await file.arrayBuffer()
            zip.file(file.name, buffer)
        }

        const zipBlob = await zip.generateAsync({ type: 'blob' })
        const zipArrayBuffer = await zipBlob.arrayBuffer()

        const fileName = `training_photos_${Date.now()}.zip`
        const filePath = `users/${user.id}/${fileName}`

        // Upload to Supabase Storage
        const { data, error: uploadError } = await supabase.storage
            .from('training-uploads')
            .upload(filePath, zipArrayBuffer, {
                contentType: 'application/zip',
                upsert: false
            })

        if (uploadError) {
            console.error('Upload error:', uploadError)
            return NextResponse.json(
                { error: 'Failed to upload zip' },
                { status: 500 }
            )
        }

        return NextResponse.json({
            message: 'Upload successful',
            path: data.path,
            userId: user.id
        })
    } catch (error) {
        console.error('API Error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
