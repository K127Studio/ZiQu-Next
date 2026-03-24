"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ConfirmationModal } from "./ConfirmationModal";

export default function DeleteSubscriptionButton({ id }: { id: string }) {
    const [isDeleting, setIsDeleting] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const router = useRouter();
    const t = useTranslations("Common");

    const handleDelete = async () => {
        setIsDeleting(true);
        try {
            const res = await fetch(`/api/subscription/${id}`, {
                method: "DELETE",
            });
            
            if (res.ok) {
                router.refresh();
            } else {
                const data = await res.json();
                alert(data.error || t("errorDeletion"));
            }
        } catch (error) {
            alert(t("errorConnection"));
        } finally {
            setIsDeleting(false);
            setShowModal(false);
        }
    };

    return (
        <>
            <button 
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setShowModal(true);
                }}
                disabled={isDeleting}
                className="p-3 bg-red-500/10 text-red-500 hover:text-white rounded-2xl transition-all hover:bg-red-500 disabled:opacity-50 flex items-center justify-center"
                title={t("delete")}
            >
                <Trash2 size={18} />
            </button>

            <ConfirmationModal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                onConfirm={handleDelete}
                title={t('deleteSubscriptionTitle')}
                message={t('deleteSubscriptionConfirm')}
                confirmLabel={t('delete')}
                cancelLabel={t('cancel')}
                loadingLabel={t('loading')}
                isLoading={isDeleting}
            />
        </>
    );
}
