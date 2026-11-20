import Link from "next/link";
import { KeyRound, Laptop, Store, Users } from "lucide-react";
import { OperatorPasswordForm, OperatorSessionsForm, StaffAccessForm } from "@/components/admin/OperatorSettingsForms";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireOperator } from "@/lib/auth";
import { isOperatorEmail, configuredOperatorEmails } from "@/lib/operator-access";
import { getPanelI18n } from "@/lib/panel-i18n";
import { panelIntlLocale } from "@/lib/panel-i18n-shared";
import { prisma } from "@/lib/prisma";

export default async function AgencySettingsPage() {
  const actor = await requireOperator();
  const { t, locale } = await getPanelI18n();
  const now = new Date();
  const [otherSessions, staff, activity, counts] = await Promise.all([
    prisma.operatorSession.count({ where: { operatorId: actor.id, id: { not: actor.sessionId }, expiresAt: { gt: now } } }),
    actor.isOwner ? prisma.operator.findMany({
      where: { OR: [{ agencyManaged: true }, { email: { in: configuredOperatorEmails() } }] },
      select: { id: true, email: true, isActive: true, passwordHash: true },
      orderBy: { email: "asc" },
    }) : [],
    prisma.auditLog.findMany({
      where: { entityType: "OperatorAccount", ...(actor.isOwner ? {} : { entityId: actor.id }) },
      select: { id: true, action: true, actorEmail: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    Promise.all([prisma.customerAccount.count(), prisma.restaurant.count()]),
  ]);

  return (
    <div className="space-y-7">
      <header className="panel-page-head panel-page-heading">
        <h1>{t("Agency settings")}</h1>
        <p className="text-muted-foreground">{t("Manage access and security for the Deniz Ajans platform.")}</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <KeyRound className="mb-2 size-5" aria-hidden="true" />
            <CardTitle><h2>{t("Your sign-in")}</h2></CardTitle>
            <CardDescription className="break-all"><bdi>{actor.email}</bdi> · {t(actor.isOwner ? "Agency owner" : "Agency staff")}</CardDescription>
          </CardHeader>
          <CardContent><OperatorPasswordForm /></CardContent>
        </Card>

        <div className="grid gap-5">
          <Card>
            <CardHeader>
              <Laptop className="mb-2 size-5" aria-hidden="true" />
              <CardTitle><h2>{t("Sessions")}</h2></CardTitle>
              <CardDescription>{t("Keep this device signed in and close your other sessions.")}</CardDescription>
            </CardHeader>
            <CardContent><OperatorSessionsForm otherSessions={otherSessions} /></CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Store className="mb-2 size-5" aria-hidden="true" />
              <CardTitle><h2>{t("Restaurant workspaces")}</h2></CardTitle>
              <CardDescription>{t("Manage restaurant users and location assignments from Customers.")}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3 text-sm">
              <dl className="flex flex-wrap gap-x-4 gap-y-1">
                <div className="flex gap-2"><dt>{t("Customer workspaces")}</dt><dd className="font-semibold">{counts[0]}</dd></div>
                <div className="flex gap-2"><dt>{t("Restaurants")}</dt><dd className="font-semibold">{counts[1]}</dd></div>
              </dl>
              <Link className="font-semibold underline underline-offset-4" href="/dashboard/customers">{t("Customers")}</Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {actor.isOwner && (
        <Card>
          <CardHeader>
            <Users className="mb-2 size-5" aria-hidden="true" />
            <CardTitle><h2>{t("Agency staff accounts")}</h2></CardTitle>
            <CardDescription>{t("Agency staff can manage restaurants and customer workspaces. Owners manage staff access.")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <StaffAccessForm />
            <ul className="divide-y border-y">
              {staff.map((account) => {
                const isOwner = isOperatorEmail(account.email);
                const pendingSetup = !account.passwordHash;
                const status = !account.isActive ? "Suspended" : pendingSetup ? "Setup pending" : "Active";
                return (
                  <li key={account.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <bdi className="break-all font-medium">{account.email}</bdi>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="outline">{t(isOwner ? "Agency owner" : "Agency staff")}</Badge>
                        <Badge variant={account.isActive ? "secondary" : "destructive"}>{t(status)}</Badge>
                      </div>
                    </div>
                    {!isOwner && (
                      <details className="mt-2 text-sm">
                        <summary className="mb-3 cursor-pointer font-semibold">{t("Manage access")}</summary>
                        <StaffAccessForm email={account.email} active={account.isActive} pendingSetup={pendingSetup} />
                      </details>
                    )}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle><h2>{t("Account activity")}</h2></CardTitle></CardHeader>
        <CardContent>
          {activity.length ? (
            <ul className="divide-y text-sm">
              {activity.map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                  <div><strong>{t(entry.action)}</strong>{entry.actorEmail && <span className="ms-2 break-all text-muted-foreground"><bdi>{entry.actorEmail}</bdi></span>}</div>
                  <time className="text-muted-foreground" dateTime={entry.createdAt.toISOString()}>
                    {entry.createdAt.toLocaleString(panelIntlLocale(locale), { dateStyle: "medium", timeStyle: "short" })}
                  </time>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted-foreground">{t("No account activity yet.")}</p>}
        </CardContent>
      </Card>
    </div>
  );
}
