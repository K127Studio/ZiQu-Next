import { notFound } from 'next/navigation';


export const metadata = {
    robots: { index: false, follow: false }, // Nasconde la pagina ai motori di ricerca
};

// app/[adminSalt]-superadmin/page.tsx
export default async function SuperAdminPage({ params }: { params: Promise<{ adminSalt: string }> }) {
    const { adminSalt } = await params;
    const secretSalt = process.env.SUPERADMIN_URL_SALT;

    if (adminSalt !== secretSalt) {
        notFound();
    }

    return <>
    
    </>;
}