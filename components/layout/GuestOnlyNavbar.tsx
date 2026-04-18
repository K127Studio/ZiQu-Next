'use client';

import { useSession } from 'next-auth/react';
import Navbar from './Navbar';

export default function GuestOnlyNavbar() {
    const { data: session, status } = useSession();
    
    // Mostra la Navbar solo se l'utente non è autenticato.
    // Se c'è una sessione, restituiamo null (quindi la nascondiamo come richiesto).
    if (status === 'loading' || session) {
        return null;
    }

    return <Navbar variant="absolute" page="home" />;
}
