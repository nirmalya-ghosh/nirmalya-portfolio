"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Clock, Loader2, Mail, Send, Sparkles } from "lucide-react";
import { usePortfolio } from "./PortfolioProvider";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface FieldErrors {
  name?: string;
  email?: string;
  message?: string;
}

export function ContactMessageForm() {
  const { content, theme, notify } = usePortfolio();
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sending, setSending] = useState(false);
  const [sentInfo, setSentInfo] = useState<{
    name: string;
    receivedAt: string;
    emailDelivered: boolean;
    subject: string;
    message: string;
  } | null>(null);

  const validate = (nextForm = form): FieldErrors => {
    const nextErrors: FieldErrors = {};
    if (nextForm.name.trim().length < 2) {
      nextErrors.name = "Please enter your name (at least 2 characters).";
    }
    if (!EMAIL_REGEX.test(nextForm.email.trim())) {
      nextErrors.email = "Please enter a valid email address (e.g. you@example.com).";
    }
    if (!nextForm.message.trim()) {
      nextErrors.message = "Please enter a message.";
    }
    return nextErrors;
  };

  const handleFieldChange = (field: "name" | "email" | "subject" | "message", value: string) => {
    const updated = { ...form, [field]: value };
    setForm(updated);
    if (sentInfo) setSentInfo(null);
    if (touched[field]) {
      setErrors(validate(updated));
    }
  };

  const handleBlur = (field: "name" | "email" | "message") => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validate(form));
  };

  const submission=React.useRef({form:"",id:""});
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, email: true, message: true });
    const nextErrors = validate(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      notify("Please complete all required (*) fields cleanly.", "error");
      return;
    }

    if(submission.current.form!==JSON.stringify(form))submission.current={form:JSON.stringify(form),id:crypto.randomUUID()}
    setSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json","Idempotency-Key":submission.current.id },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        field?: keyof FieldErrors;
        message?: string;
        receivedAt?: string;
        emailDelivered?: boolean;
      };
      if (res.ok && data.ok) {
        submission.current={form:"",id:""};window.dispatchEvent(new Event("ng:contact-sent"));
        notify(
          data.emailDelivered
            ? "Message sent! Nirmalya has received your inquiry."
            : data.message || "Saved to Nirmalya's portfolio inbox.",
          data.emailDelivered ? "success" : "info"
        );
        setSentInfo({
          name: form.name.trim(),
          receivedAt: data.receivedAt || new Date().toISOString(),
          emailDelivered: Boolean(data.emailDelivered),
          subject: form.subject.trim() || `Message from ${form.name.trim()}`,
          message: form.message.trim(),
        });
        setForm({ name: "", email: "", subject: "", message: "" });
        setTouched({});
        setErrors({});
      } else {
        if (data.field) {
          setErrors((prev) => ({ ...prev, [data.field!]: data.error }));
        }
        notify(data.error || "Please check your message.", "error");
      }
    } catch {
      notify("Network error sending message. Please try again.", "error");
    } finally {
      setSending(false);
    }
  };

  const starClass = theme === "light" ? "text-blue-600" : "text-sky-400";
  const inputBase =
    theme === "light"
      ? "w-full px-4 py-3 rounded-2xl bg-white/35 backdrop-blur-sm border text-sm text-slate-950 outline-none transition placeholder:text-slate-900/60 placeholder:opacity-100"
      : "w-full px-4 py-3 rounded-2xl bg-white/[0.06] backdrop-blur-sm border text-sm text-slate-50 outline-none transition placeholder:text-slate-100/60 placeholder:opacity-100";
  const getInputBorder = (hasErr: boolean) =>
    hasErr
      ? "border-rose-500/70 focus:ring-2 focus:ring-rose-500/30"
      : theme === "light"
        ? "border-slate-900/20 focus:border-blue-600 focus:bg-white/50 focus:ring-2 focus:ring-blue-500/20"
        : "border-white/20 focus:border-sky-400/70 focus:bg-white/10 focus:ring-2 focus:ring-sky-400/25";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold tracking-tight">Direct Message</h3>
        <span className="text-[11px] tabular-nums opacity-70">
          <span className={`${starClass} font-bold`} aria-hidden="true">
            *
          </span>{" "}
          Required fields
        </span>
      </div>

      <AnimatePresence initial={false}>
        {sentInfo && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className={`rounded-2xl border p-4 space-y-3 ${
              sentInfo.emailDelivered
                ? theme === "light"
                  ? "bg-emerald-50/85 border-emerald-200 text-slate-900"
                  : "bg-emerald-500/10 border-emerald-500/30 text-slate-100"
                : theme === "light"
                  ? "bg-blue-50/85 border-blue-200 text-slate-900"
                  : "bg-blue-500/10 border-blue-500/30 text-slate-100"
            }`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  sentInfo.emailDelivered
                    ? theme === "light"
                      ? "bg-emerald-600 text-white"
                      : "bg-emerald-500/20 text-emerald-400"
                    : theme === "light"
                      ? "bg-blue-600 text-white"
                      : "bg-blue-500/20 text-blue-400"
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold tracking-tight flex items-center gap-1.5">
                    <span>
                      {sentInfo.emailDelivered
                        ? "Delivered to Nirmalya's Inbox"
                        : "Saved to Portfolio Inbox"}
                    </span>
                    <Sparkles className="w-3 h-3 opacity-70" />
                  </p>
                  <span className="text-[10px] tabular-nums opacity-65 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Usually replies within 24h
                  </span>
                </div>
                <p className="text-xs opacity-80 leading-relaxed">
                  {sentInfo.emailDelivered ? (
                    <>
                      Thanks <strong>{sentInfo.name}</strong> — your note has been routed
                      directly to <strong>{content.contact.email}</strong>. Look forward to
                      connecting soon!
                    </>
                  ) : (
                    <>
                      Thanks <strong>{sentInfo.name}</strong> — saved securely to Nirmalya&apos;s
                      inbox. You can also send a direct mail copy below.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-current/10">
              <a
                href={`mailto:${content.contact.email}?subject=${encodeURIComponent(
                  sentInfo.subject
                )}&body=${encodeURIComponent(sentInfo.message)}`}
                className="liquid-pill px-3 py-1.5 rounded-full text-[11px] font-medium inline-flex items-center gap-1.5 hover:bg-white/20 transition"
              >
                <Mail className="w-3 h-3" />
                <span>{sentInfo.emailDelivered ? "Keep Mail Copy" : "Send via Mail App"}</span>
              </a>
              <button
                type="button"
                onClick={() => setSentInfo(null)}
                className="text-[11px] font-medium opacity-65 hover:opacity-100 transition px-2 py-1"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div>
        <label htmlFor="contact-name" className="block text-xs font-semibold mb-1.5">
          Name{" "}
          <span className={starClass} aria-hidden="true">
            *
          </span>
          <span className="sr-only"> (required)</span>
        </label>
        <input
          id="contact-name"
          name="name"
          required
          aria-required="true"
          aria-invalid={Boolean(errors.name)}
          value={form.name}
          onChange={(e) => handleFieldChange("name", e.target.value)}
          onBlur={() => handleBlur("name")}
          placeholder="Your name"
          className={`${inputBase} ${getInputBorder(Boolean(errors.name))}`}
        />
        {errors.name && (
          <p role="alert" className="text-[11px] text-rose-400 mt-1">
            {errors.name}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="contact-email" className="block text-xs font-semibold mb-1.5">
          Email{" "}
          <span className={starClass} aria-hidden="true">
            *
          </span>
          <span className="sr-only"> (required)</span>
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          aria-required="true"
          aria-invalid={Boolean(errors.email)}
          value={form.email}
          onChange={(e) => handleFieldChange("email", e.target.value)}
          onBlur={() => handleBlur("email")}
          placeholder="you@example.com"
          className={`${inputBase} ${getInputBorder(Boolean(errors.email))}`}
        />
        {errors.email && (
          <p role="alert" className="text-[11px] text-rose-400 mt-1">
            {errors.email}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="contact-subject" className="block text-xs font-semibold mb-1.5">
          Subject{" "}
          <span className="text-[11px] font-normal opacity-50">(optional)</span>
        </label>
        <input
          id="contact-subject"
          name="subject"
          value={form.subject}
          onChange={(e) => handleFieldChange("subject", e.target.value)}
          placeholder="Internship / Project / Collaboration"
          className={`${inputBase} ${getInputBorder(false)}`}
        />
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-xs font-semibold mb-1.5">
          Message{" "}
          <span className={starClass} aria-hidden="true">
            *
          </span>
          <span className="sr-only"> (required)</span>
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          aria-required="true"
          aria-invalid={Boolean(errors.message)}
          rows={4}
          value={form.message}
          onChange={(e) => handleFieldChange("message", e.target.value)}
          onBlur={() => handleBlur("message")}
          placeholder="What would you like to work on together?"
          className={`${inputBase} resize-y min-h-[120px] ${getInputBorder(Boolean(errors.message))}`}
        />
        {errors.message && (
          <p role="alert" className="text-[11px] text-rose-400 mt-1">
            {errors.message}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={sending}
        className="liquid-glass-blue glass-shimmer px-7 py-3 rounded-full text-xs font-bold tracking-wider uppercase inline-flex items-center gap-2 disabled:opacity-60"
      >
        {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        <span>{sending ? "Sending..." : "Send Message"}</span>
      </button>
    </form>
  );
}
