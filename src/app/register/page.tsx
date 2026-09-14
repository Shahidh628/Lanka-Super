"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Logo from "@/components/Logo";
import AuthHeader from "@/components/AuthHeader";
import PasswordInput from "@/components/PasswordInput";

interface FieldErrors {
  name?: string;
  email?: string;
  phone?: string;
  password?: string;
}

function validate(form: { name: string; email: string; phone: string; password: string }): FieldErrors {
  const errors: FieldErrors = {};

  // Name: letters and spaces only
  if (!form.name.trim()) errors.name = "Full name is required.";
  else if (/[^a-zA-Z\s]/.test(form.name)) errors.name = "Name must contain letters only — no numbers or special characters.";

  // Email: basic format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!form.email.trim()) errors.email = "Email is required.";
  else if (!emailRegex.test(form.email)) errors.email = "Invalid email address — please enter a valid email (e.g. user@example.com).";

  // Phone: optional but if entered must be digits only and valid Sri Lankan format
  if (form.phone.trim()) {
    if (/[^0-9]/.test(form.phone)) errors.phone = "Phone number must contain digits only — invalid characters detected.";
    else if (!/^07\d{8}$/.test(form.phone)) errors.phone = "Phone must be a valid Sri Lankan number starting with 07 and 10 digits total (e.g. 0712345678).";
  }

  // Password
  if (form.password.length < 6) errors.password = "Password must be at least 6 characters.";

  return errors;
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errors = validate(form);
    if (Object.keys(errors).length > 0) { setFieldErrors(errors); return; }
    setFieldErrors({}); setServerError(""); setLoading(true);
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setServerError(typeof data.error === "string" ? data.error : "Registration failed");
      return;
    }
    router.push(next ? `/login?registered=1&next=${encodeURIComponent(next)}` : "/login?registered=1");
  }

  return (
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">
          <div className="flex justify-center mb-6">
            <Logo variant="full" size={80} showText={false} />
          </div>
          <h1 className="text-2xl font-bold text-emerald-700 mb-1 text-center">Create account</h1>
          <p className="text-gray-500 mb-6 text-center text-sm">Join Lanka Super for fresh delivery</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <input placeholder="Full name" required value={form.name}
                onChange={(e) => { setForm({ ...form, name: e.target.value }); setFieldErrors(f => ({ ...f, name: undefined })); }}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none ${fieldErrors.name ? "border-red-400" : "border-gray-300"}`} />
              {fieldErrors.name && <p className="text-red-500 text-xs mt-1">{fieldErrors.name}</p>}
            </div>
            <div>
              <input type="text" placeholder="Email" required value={form.email}
                onChange={(e) => { setForm({ ...form, email: e.target.value }); setFieldErrors(f => ({ ...f, email: undefined })); }}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none ${fieldErrors.email ? "border-red-400" : "border-gray-300"}`} />
              {fieldErrors.email && <p className="text-red-500 text-xs mt-1">{fieldErrors.email}</p>}
            </div>
            <div>
              <input type="tel" placeholder="Phone — digits only, e.g. 0712345678 (optional)" value={form.phone}
                onChange={(e) => { setForm({ ...form, phone: e.target.value }); setFieldErrors(f => ({ ...f, phone: undefined })); }}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none ${fieldErrors.phone ? "border-red-400" : "border-gray-300"}`} />
              {fieldErrors.phone && <p className="text-red-500 text-xs mt-1">{fieldErrors.phone}</p>}
            </div>
            <div>
              <PasswordInput placeholder="Password (min 6 characters)" required minLength={6} value={form.password}
                onChange={(e) => { setForm({ ...form, password: e.target.value }); setFieldErrors(f => ({ ...f, password: undefined })); }}
                className={`px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none ${fieldErrors.password ? "border-red-400" : "border-gray-300"}`} />
              {fieldErrors.password && <p className="text-red-500 text-xs mt-1">{fieldErrors.password}</p>}
            </div>
            {serverError && <p className="text-red-600 text-sm">{serverError}</p>}
            <button type="submit" disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 rounded-lg transition disabled:opacity-50">
              {loading ? "Creating account..." : "Register"}
            </button>
          </form>
          <p className="text-center text-sm text-gray-600 mt-6">
            Already have an account?{" "}
            <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="text-emerald-600 font-medium hover:underline">Sign in</Link>
          </p>
        </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex flex-col">
      <AuthHeader />
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <Suspense fallback={<div className="text-gray-500">Loading...</div>}>
          <RegisterForm />
        </Suspense>
      </div>
    </div>
  );
}