"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Building2 } from "lucide-react";
import { loginCustomer } from "@/lib/actions/customer-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/shared/AuthShell";
import { PanelLanguageSwitcher } from "@/components/shared/PanelLanguageSwitcher";
import { usePanelI18n } from "@/components/shared/PanelI18nProvider";

export function CustomerLoginForm({ message }: { message?: string }) {
  const { t, locale } = usePanelI18n();
  const [state, action, pending] = useActionState(loginCustomer, { error: null });
  return (
    <AuthShell>
      <Card className="auth-card">
        <CardHeader>
          <div className="auth-icon">
            <Building2 className="size-5" />
          </div>
          <CardTitle className="auth-title"><h1>{t("Restaurant portal")}</h1></CardTitle>
          <CardDescription>{t("Manage your menu, brand, and restaurant information.")}</CardDescription>
          <div className="auth-language"><PanelLanguageSwitcher /></div>
          <p className="text-sm text-muted-foreground">
            {t("Deniz Ajans staff?")}{" "}
            <Link href="/login" className="font-semibold text-foreground underline underline-offset-4">
              {t("Operator sign in")}
            </Link>
          </p>
        </CardHeader>
        <CardContent>
          <form action={action} className="space-y-4">
            <input type="hidden" name="locale" value={locale} />
            <div className="space-y-2">
              <Label htmlFor="customer-email">{t("Email")}</Label>
              <Input id="customer-email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customer-password">{t("Password")}</Label>
              <Input id="customer-password" name="password" type="password" autoComplete="current-password" required />
            </div>
            {message && <p className="text-sm text-emerald-700">{t(message)}</p>}
            {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? t("Signing in…") : t("Sign in")}
            </Button>
          </form>
          <div className="mt-6 space-y-3 border-t pt-5 text-sm text-muted-foreground">
            <p>
              {t("First visit? Open the activation link sent by your Deniz Ajans operator to choose a password.")}
            </p>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
