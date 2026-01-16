import { NextResponse } from 'next/server';

const KIE_TOKEN = process.env.KIE_TOKEN;

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const taskId = searchParams.get('taskId');

        if (!taskId) return NextResponse.json({ error: 'Missing taskId' }, { status: 400 });
        if (!KIE_TOKEN) return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });

        // Proxy the stats call
        const pollRes = await fetch(`https://api.kie.ai/api/v1/veo/record-info?taskId=${taskId}`, {
            headers: { "Authorization": `Bearer ${KIE_TOKEN}` }
        });

        if (!pollRes.ok) {
            throw new Error(`Kie status error: ${pollRes.statusText}`);
        }

        const data = await pollRes.json();
        return NextResponse.json(data);

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
