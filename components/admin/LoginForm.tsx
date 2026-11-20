"use client";

import Link from "next/link";
import { useActionState } from "react";
import { UtensilsCrossed } from "lucide-react";
import { loginOperator } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AuthShell } from "@/components/shared/AuthShell";
import { PanelLanguageSwitcher } from "@/components/shared/PanelLanguageSwitcher";
import { usePanelI18n } from "@/components/shared/PanelI18nProvider";

export function LoginForm({ initialError, allowUsername }: { initialError: string | null; allowUsername: boolean }) {
  const { t, locale } = usePanelI18n();
  const [state, action, pending] = useActionState(loginOperator, {
    error: initialError,
  });

  return (
    <AuthShell>
      <Card className="auth-card">
        <CardHeader>
          <div className="auth-icon">
            <UtensilsCrossed className="size-5" />
          </div>
          <CardTitle className="auth-title"><h1>{t("Operator dashboard")}</h1></CardTitle>
          <CardDescription>{t("Manage restaurants, customers, and publishing.")}</CardDescription>
          <div className="auth-language"><PanelLanguageSwitcher /></div>
        </CardHeader>
        <CardContent>
          <form action={action} className="flex flex-col gap-4">
            <input type="hidden" name="locale" value={locale} />
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">{t(allowUsername ? "Username or email" : "Email")}</Label>
              <Input
                id="email"
                name="email"
                type={allowUsername ? "text" : "email"}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">{t("Password")}</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </div>
            {state.error && (
              <p className="text-sm text-destructive" role="alert">
                {t(state.error)}
              </p>
            )}
            <Button type="submit" disabled={pending}>
              {pending ? t("Signing in…") : t("Sign in")}
            </Button>
          </form>
          <p className="mt-4 text-sm text-muted-foreground">{t("Forgot your password? Ask your agency owner for a recovery link.")}</p>
          <p className="mt-6 border-t pt-5 text-sm text-muted-foreground">
            {t("Restaurant customer?")}{" "}
            <Link href="/portal/login" className="font-medium text-foreground underline-offset-4 hover:underline">
              {t("Open the customer portal")}
            </Link>
          </p>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
