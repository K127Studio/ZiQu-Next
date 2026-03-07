'use client';

import { useEffect, useState } from 'react';
import Pusher from 'pusher-js';

// 1. Definiamo la struttura del messaggio
interface MessageData {
  text: string;
  timestamp: string;
}

// 2. Definiamo la struttura dell'errore di Pusher (per evitare errori di accesso alle proprietà)
interface PusherError {
  error?: {
    data?: {
      code?: string;
    };
  };
}

export default function Home() {
  const [status, setStatus] = useState<string>('Disconnected 🔴');
  const [messages, setMessages] = useState<MessageData[]>([]);

  useEffect(() => {
    // --- 1. CONFIGURAZIONE ---
    const pusher = new Pusher(process.env.NEXT_PUBLIC_SOKETI_KEY!, {
      wsHost: process.env.NEXT_PUBLIC_SOKETI_HOST!,
      wsPort: Number(process.env.NEXT_PUBLIC_SOKETI_PORT!),
      wssPort: Number(process.env.NEXT_PUBLIC_SOKETI_PORT!),
      forceTLS: process.env.NEXT_PUBLIC_USE_TLS === 'true',
      disableStats: true,
      enabledTransports: ['ws', 'wss'],
      cluster: ''
    });

    // --- 2. MONITORAGGIO STATO ---
    pusher.connection.bind('connected', () => setStatus('Connected to Railway Soketi! 🟢'));
    pusher.connection.bind('disconnected', () => setStatus('Disconnected 🔴'));
    pusher.connection.bind('failed', () => setStatus('Connection Error ⚠️'));

    // Gestione errore con tipizzazione corretta
    pusher.connection.bind('error', (err: PusherError) => {
      console.error("Pusher Error:", err);
      const errorCode = err?.error?.data?.code || 'Generic';
      setStatus(`Error: ${errorCode}`);
    });

    // --- 3. SOTTOSCRIZIONE ---
    const channel = pusher.subscribe('test-channel');

    // Qui specifichiamo che 'data' rispetta l'interfaccia MessageData
    channel.bind('test-event', (data: MessageData) => {
      console.log('Event received:', data);
      setMessages((prev) => [...prev, data]);
    });

    // --- 4. CLEANUP (Quando esci dalla pagina) ---
    return () => {
      pusher.unsubscribe('test-channel');
      pusher.disconnect();
    };
  }, []);

  const sendPing = async () => {
    try {
      await fetch('/api/trigger', {
        method: 'POST',
        body: JSON.stringify({ message: 'Ping da Next.js! ' + new Date().toLocaleTimeString() }),
      });
    } catch (e) {
      console.error("Errore invio:", e);
    }
  };

  return (
    <div style={{ padding: '50px', fontFamily: 'sans-serif' }}>
      <h1>Soketi Test on Railway 🚆</h1>

      <h3>Status: {status}</h3>

      <button
        onClick={sendPing}
        style={{ padding: '10px 20px', cursor: 'pointer', fontSize: '16px' }}
      >
        SEND PING
      </button>

      <div style={{ marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '20px' }}>
        {messages.map((msg, i) => (
          <div key={i} style={{ borderBottom: '1px solid #ccc', padding: '5px' }}>
            <strong>{msg.timestamp}:</strong> {msg.text}
          </div>
        ))}
        {messages.length === 0 && <p style={{ color: '#888' }}>No messages received...</p>}
      </div>
    </div>
  );
}