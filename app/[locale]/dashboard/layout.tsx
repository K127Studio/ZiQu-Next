import { Sidebar } from '@/components/common/sidebar'
import { StripePortalWrapper } from '@/components/host/StripePortal/StripePortalWrapper';

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
            <Sidebar>
                <StripePortalWrapper />
            </Sidebar>
            <main className="flex-1 p-8 overflow-y-auto">
                <div className="max-w-7xl mx-auto">
                    {children}
                </div>
            </main>
        </div>
    );
}
