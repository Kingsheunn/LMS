import { EmailActionForm } from "@/components/settings/email-action-form";
export default async function ResetPassword({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const query = await searchParams;
  return <EmailActionForm mode="reset" token={query.error ? undefined : query.token} />;
}
