"use client";

import { useState } from "react";
import FeedbackModal from "@/components/FeedbackModal";
import { useUserProfile } from "@/lib/use-user";

export default function FeedbackButton() {
  const { isAuthenticated, loading } = useUserProfile();
  const [isOpen, setIsOpen] = useState(false);

  if (loading || !isAuthenticated) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="at-feedback"
      >
        Feedback
      </button>
      {isOpen && (
        <FeedbackModal
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          origem="botao_flutuante"
        />
      )}
    </>
  );
}
