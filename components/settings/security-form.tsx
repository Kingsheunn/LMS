"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function SecurityForm() {
  const [saving, setSaving] = useState(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);
  const router = useRouter();
  async function finishSignOut() {
    setSaving(true);
    try {
      const { error } = await authClient.signOut();
      if (error) throw new Error("Sign-out failed.");
      toast.success("Password updated. Sign in with your new password.");
      router.replace("/sign-in"); router.refresh();
    } catch {
      toast.error("Password updated, but sign-out failed. Please retry signing out.");
    } finally { setSaving(false); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const newPassword = String(fields.get("new"));
    if (newPassword !== fields.get("confirm")) return void toast.error("Passwords do not match.");
    setSaving(true);
    try {
      const { error } = await authClient.changePassword({ currentPassword: String(fields.get("current")), newPassword, revokeOtherSessions: true });
      if (error) throw new Error(error.message || "Could not update password.");
      setPasswordUpdated(true);
      await finishSignOut();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not update password."); }
    finally { setSaving(false); }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Password</CardTitle>
        <CardDescription>
          Change your password here. After saving, you&apos;ll be logged out.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {passwordUpdated ? <div className="space-y-4">
          <p role="status">Your password is updated. Sign out to finish.</p>
          <Button onClick={finishSignOut} disabled={saving}>{saving ? "Signing out…" : "Retry sign out"}</Button>
        </div> :
        <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="current">Current Password</Label>
          <Input id="current" name="current" type="password" autoComplete="current-password" required disabled={saving} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new">New Password</Label>
          <Input id="new" name="new" type="password" autoComplete="new-password" minLength={8} maxLength={128} required disabled={saving} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Confirm Password</Label>
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} maxLength={128} required disabled={saving} />
        </div>
        <div className="flex justify-end">
          <Button disabled={saving}>{saving ? "Updating…" : "Update Password"}</Button>
        </div>
        </form>}
      </CardContent>
    </Card>
  );
}
