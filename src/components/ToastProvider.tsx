"use client";
import { Toaster } from "react-hot-toast";

export default function ToastProvider() {
  return (
    <Toaster
      position="bottom-center"
      toastOptions={{
        duration: 3000,
        style: {
          background: "#065f46",
          color: "#fff",
          padding: "12px 20px",
          borderRadius: "12px",
          fontWeight: 500,
          fontSize: "14px",
        },
        success: {
          iconTheme: { primary: "#10b981", secondary: "#fff" },
        },
        error: {
          style: { background: "#dc2626" },
          iconTheme: { primary: "#ef4444", secondary: "#fff" },
        },
      }}
    />
  );
}