import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { UserRole } from '@/types'; // Importiamo l'enum centralizzato

/**
 * Definiamo l'interfaccia della risposta per coerenza con il frontend
 * Questo assicura che il frontend riceva esattamente ciò che si aspetta.
 */
interface PrecheckResponse {
    isSuperAdmin: boolean;
    role?: UserRole;
    message?: string;
}

const DENIED: PrecheckResponse = { 
    isSuperAdmin: false, 
    message: 'Invalid credentials' 
};

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { email, password } = body;

        // 1. Validazione base degli input
        if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
            return NextResponse.json(
                { isSuperAdmin: false, message: 'Missing credentials' },
                { status: 400 }
            );
        }

        // 2. Cerca l'utente nel database
        // Nota: Prisma genera già i tipi per i modelli, quindi 'user' sarà tipizzato automaticamente
        const user = await prisma.user.findUnique({
            where: { email: email.trim().toLowerCase() },
            select: { password: true, role: true },
        });

        // Se l'utente non esiste o non ha password (OAuth-only)
        if (!user || !user.password) {
            // Timing attack protection
            await bcrypt.compare(password, '$2a$10$xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx');
            return NextResponse.json(DENIED, { status: 401 });
        }

        // 3. Verifica la password con bcryptjs
        const isPasswordCorrect = await bcrypt.compare(password, user.password);

        if (!isPasswordCorrect) {
            return NextResponse.json(DENIED, { status: 401 });
        }

        // 4. Verifica se ha il ruolo SUPERUSER usando l'ENUM
        // Usando UserRole.SUPERUSER evitiamo errori di battitura come 'SUPER_USER' o 'superuser'
        if (user.role !== UserRole.SUPERUSER) {
            return NextResponse.json(DENIED, { status: 401 });
        }

        // 5. Successo
        // Restituiamo anche il role per permettere al frontend (SuperSignInForm) 
        // di fare il check extra che abbiamo aggiunto prima.
        return NextResponse.json(
            { isSuperAdmin: true, role: user.role }, 
            { status: 200 }
        );

    } catch (error) {
        console.error('Admin Precheck Error:', error);
        return NextResponse.json(
            { isSuperAdmin: false, message: 'Internal Server Error' },
            { status: 500 }
        );
    }
}