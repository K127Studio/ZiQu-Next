import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

// Risposta generica per non rivelare se l'email esiste o meno
const DENIED = { isSuperAdmin: false, message: 'Invalid credentials' };

export async function POST(req: Request) {
    try {
        const { email, password } = await req.json();

        // 1. Validazione base degli input
        if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
            return NextResponse.json(
                { isSuperAdmin: false, message: 'Missing credentials' },
                { status: 400 }
            );
        }

        // 2. Cerca l'utente nel database
        const user = await prisma.user.findUnique({
            where: { email: email.trim().toLowerCase() },
            select: { password: true, role: true },
        });

        // Se l'utente non esiste o non ha password (OAuth-only)
        if (!user || !user.password) {
            // Eseguiamo un hash fittizio per evitare timing attacks
            await bcrypt.compare(password, '$2a$10$xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx');
            return NextResponse.json(DENIED, { status: 401 });
        }

        // 3. Verifica la password con bcryptjs
        const isPasswordCorrect = await bcrypt.compare(password, user.password);

        if (!isPasswordCorrect) {
            return NextResponse.json(DENIED, { status: 401 });
        }

        // 4. Verifica se ha il ruolo SUPERUSER
        if (user.role !== 'SUPERUSER') {
            // Stesso messaggio generico — non rivela che l'utente esiste ma non è admin
            return NextResponse.json(DENIED, { status: 401 });
        }

        // 5. Successo: l'utente è chi dice di essere ed è un superadmin
        // Non restituiamo dati sensibili, solo la conferma per attivare il 2FA sul front-end
        return NextResponse.json({ isSuperAdmin: true }, { status: 200 });

    } catch (error) {
        console.error('Admin Precheck Error:', error);
        return NextResponse.json(
            { isSuperAdmin: false, message: 'Internal Server Error' },
            { status: 500 }
        );
    }
}