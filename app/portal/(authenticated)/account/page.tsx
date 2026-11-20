import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChangePasswordForm,
  CustomerMemberAccessControls,
  InviteStaffForm,
} from "@/components/customer/CustomerAccountForms";
import { requireCustomerUser } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { getPanelI18n } from "@/lib/panel-i18n";

export default async function CustomerAccountPage() {
  const customer = await requireCustomerUser();
  const { t } = await getPanelI18n();
  const ownedRestaurants = customer.memberships
    .filter((membership) => membership.role === "OWNER")
    .map((membership) => membership.restaurantId);
  const [users, invitations] = await Promise.all([
    prisma.customerUser.findMany({
      where: {
        accountId: customer.accountId,
        memberships: {
          some: { restaurantId: { in: ownedRestaurants } },
        },
      },
      include: {
        memberships: {
          where: { restaurantId: { in: ownedRestaurants } },
          include: { restaurant: { select: { businessName: true } } },
        },
      },
      orderBy: { email: "asc" },
    }),
    prisma.customerInvitation.findMany({
      where: {
        customerAccountId: customer.accountId,
        restaurantIds: { hasSome: ownedRestaurants },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);
  const restaurantChoices = await prisma.restaurant.findMany({
    where: { id: { in: ownedRestaurants } },
    select: { id: true, businessName: true },
    orderBy: { businessName: "asc" },
  });

  return (
    <div className="space-y-6">
      <div className="panel-page-head panel-page-heading">
        <h1 className="text-2xl font-semibold">{t("Account settings")}</h1>
        <p className="text-muted-foreground">{customer.account.name} · {customer.account.plan.toLowerCase()} {t("plan")}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChangePasswordForm />
        {restaurantChoices.length > 0 && <InviteStaffForm restaurants={restaurantChoices} />}
      </div>
      {ownedRestaurants.length > 0 ? (
        <Card>
          <CardHeader><CardTitle className="text-base">{t("People and access")}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <CustomerMemberAccessControls
              currentUserId={customer.id}
              users={users.map((user) => ({
                id: user.id,
                name: user.name,
                email: user.email,
                memberships: user.memberships.map((membership) => ({
                  id: membership.id,
                  role: membership.role,
                  restaurant: {
                    businessName: membership.restaurant.businessName,
                  },
                })),
              }))}
            />
            {!users.length && <p className="text-sm text-muted-foreground">{t("No activated users for the locations you own.")}</p>}
          </CardContent>
        </Card>
      ) : (
        <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
          {t("Team management is available to restaurant owners. Your personal password can still be changed above.")}
        </p>
      )}
      {invitations.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">{t("Invitation history")}</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {invitations.map((invite) => <div key={invite.id} className="flex justify-between gap-3"><span>{invite.email} · {t(invite.role.toLowerCase())}</span><Badge variant="outline">{t(invite.acceptedAt ? "Accepted" : invite.expiresAt <= new Date() ? "Expired" : "Pending")}</Badge></div>)}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
