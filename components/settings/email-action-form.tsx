"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function EmailActionForm({ mode, token, email = "", verified = false }: {
  mode: "forgot" | "reset" | "verify"; token?: string; email?: string; verified?: boolean;
}) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(verified ? "Verification link processed. You can sign in to your account." : "");
  const [error, setError] = useState("");
  const title = mode === "reset" ? "Set a new password" : mode === "forgot" ? "Reset your password" : "Verify your email";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const newPassword = String(fields.get("password") || "");
    if (mode === "reset" && newPassword !== fields.get("confirm")) return setError("Passwords do not match.");
    setSaving(true); setError(""); setMessage("");
    try {
      const address = String(fields.get("email") || "");
      const result = mode === "reset"
        ? await authClient.resetPassword({ token: token || "", newPassword })
        : mode === "forgot"
          ? await authClient.requestPasswordReset({ email: address, redirectTo: `${window.location.origin}/reset-password` })
          : await authClient.sendVerificationEmail({ email: address, callbackURL: `${window.location.origin}/verify?verified=1` });
      if (result.error) throw new Error(result.error.message || "Could not complete this request.");
      setMessage(mode === "reset" ? "Password updated. Sign in with your new password."
        : "If this address is eligible, an email link is on its way. Check your inbox and spam folder.");
    } catch (error) { setError(error instanceof Error ? error.message : "Could not complete this request."); }
    finally { setSaving(false); }
  }
  return (
    <Card className="border-border/50 shadow-xl bg-card/95">
      <CardHeader><CardTitle className="text-center text-2xl">{title}</CardTitle></CardHeader>
      <CardContent className="space-y-5">
        {message && <p role="status" className="text-sm">{message}</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {mode === "reset" && !token ? <p>This reset link is missing or expired. <Link href="/forgot-password" className="underline">Request a new link</Link>.</p> : (
          <form onSubmit={submit} className="space-y-4">
            {mode === "reset" ? <>
              <Label htmlFor="new-password">New password</Label>
              <Input id="new-password" name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" required disabled={saving} />
              <Label htmlFor="confirm-password">Confirm password</Label>
              <Input id="confirm-password" name="confirm" type="password" minLength={8} maxLength={128} autoComplete="new-password" required disabled={saving} />
            </> : <>
              <Label htmlFor="account-email">Email</Label>
              <Input id="account-email" name="email" type="email" autoComplete="email" defaultValue={email} required disabled={saving} />
            </>}
            <Button className="w-full" disabled={saving}>{saving ? "Sending…" : mode === "reset" ? "Update password" : mode === "forgot" ? "Send reset link" : "Send verification link"}</Button>
          </form>
        )}
        <Link href="/sign-in" className="block text-center text-sm underline">Back to sign in</Link>
      </CardContent>
    </Card>
  );
}
