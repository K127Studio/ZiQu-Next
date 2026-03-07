import Pusher from "pusher";

export const pusherServer = new Pusher({
  appId: process.env.SOKETI_APP_ID!,
  key: process.env.NEXT_PUBLIC_SOKETI_KEY!,
  secret: process.env.SOKETI_SECRET!,
  host: process.env.SOKETI_HOST!,
  port: process.env.NEXT_PUBLIC_SOKETI_PORT!,
  useTLS: process.env.NEXT_PUBLIC_USE_TLS === 'true',
});
