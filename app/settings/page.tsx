import { requireUser } from "@/lib/auth-utils";
import { Suspense } from "react";
import { ProfileForm } from "@/components/settings/profile-form";
import { SecurityForm } from "@/components/settings/security-form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BillingHistory } from "@/components/settings/billing-history";

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="text-3xl font-bold mb-8">Settings</h1>
      
      <Tabs defaultValue="profile" className="space-y-8">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium">Profile</h3>
              <p className="text-sm text-muted-foreground">
                Manage your public profile and private information.
              </p>
            </div>
            <ProfileForm user={user} />
          </div>
        </TabsContent>

        <TabsContent value="security">
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium">Security</h3>
              <p className="text-sm text-muted-foreground">
                Update your password and manage your account security.
              </p>
            </div>
            <SecurityForm />
          </div>
        </TabsContent>

        <TabsContent value="billing">
          <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading billing history...</p>}>
            <BillingHistory userId={user.id} />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}
