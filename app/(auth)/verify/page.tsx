import { EmailActionForm } from "@/components/settings/email-action-form";
export default async function Verify({ searchParams }: { searchParams: Promise<{ email?: string; verified?: string }> }) {
  const query = await searchParams;
  return <EmailActionForm mode="verify" email={query.email} verified={query.verified === "1"} />;
}
