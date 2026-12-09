import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Backend සඳහා Supabase Service Role Key එක භාවිතා කරන්න
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// 1. Meta Webhook Verification (GET Request)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new NextResponse(challenge, { status: 200 });
  }
  return new NextResponse('Forbidden', { status: 403 });
}

// 2. WhatsApp පණිවිඩයක් ආ විට ක්‍රියාත්මක වන කොටස (POST Request)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

    if (message && message.type === 'text') {
      const senderPhone = message.from; // උදා: "94771234567"
      const textBody = message.text.body.trim(); // උදා: "Verify HR-8492"

      // පණිවිඩය ඇතුළේ ඇති HR-XXXX කේතය වෙන් කර ගැනීම
      const match = textBody.match(/HR-\d{4}/i);
      if (match) {
        const code = match[0].toUpperCase();

        // ඩේටාබේස් එකේ status එක 'verified' ලෙස වෙනස් කිරීම
        await supabaseAdmin
          .from('whatsapp_verifications')
          .update({ status: 'verified', phone: senderPhone })
          .eq('code', code)
          .eq('status', 'pending');
      }
    }

    return NextResponse.json({ status: 'ok' }, { status: 200 });
  } catch (error) {
    console.error('Webhook Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}