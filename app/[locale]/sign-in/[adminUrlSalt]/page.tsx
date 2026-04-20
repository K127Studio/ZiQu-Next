// app/[locale]/sign-in/[adminUrlSalt]/page.tsx
import { notFound } from 'next/navigation';
import LoginForm from '@/components/superadmin/sign-in/SignInForm';

export default async function SuperAdminPage({ 
  params 
}: { 
  params: Promise<{ locale: string; adminUrlSalt: string }> 
}) {
    // 1. Aspettiamo i parametri (obbligatorio in Next 15)
    const { adminUrlSalt } = await params;
    
    // 2. Recuperiamo il segreto dal server
    const secretSalt = process.env.SUPERADMIN_URL_SALT;

    // 3. Controllo di sicurezza: se il salt nell'URL non coincide, 404 immediato
    if (adminUrlSalt !== secretSalt) {
        notFound();
    }

    return (
        <main className="min-h-screen bg-custom-dark flex items-center justify-center p-6">
            <div className="w-full max-w-md">
                <LoginForm />
            </div>
        </main>
    );
}