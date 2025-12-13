import Pusher from 'pusher';
import { NextResponse } from 'next/server';

const pusher = new Pusher({
  appId: process.env.SOKETI_APP_ID,
  key: process.env.NEXT_PUBLIC_SOKETI_KEY,
  secret: process.env.SOKETI_SECRET,
  host: process.env.SOKETI_HOST, // Il dominio pubblico di Railway
  port: process.env.NEXT_PUBLIC_SOKETI_PORT, // 443
  useTLS: true, // TRUE perché usiamo la porta 443 (HTTPS)
});

export async function POST(req) {
  try {
    const { message } = await req.json();

    await pusher.trigger('test-channel', 'test-event', {
      text: message,
      timestamp: new Date().toISOString()
    });

    return NextResponse.json({ status: 'sent' });
  } catch (error) {
    console.error("Errore Backend Pusher:", error);
    return NextResponse.json({ status: 'error', error: error.message }, { status: 500 });
  }
}