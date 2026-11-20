"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ExternalLink, Eye, LayoutList, Settings } from "lucide-react";
import { toast } from "sonner";
import { togglePublish } from "@/lib/actions/restaurant";
import { publicMenuUrl } from "@/lib/public-url";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { usePanelI18n } from "@/components/shared/PanelI18nProvider";

export function CustomerRestaurantCard({
  restaurant,
  canEdit,
}: {
  restaurant: {
    id: string;
    slug: string;
    businessName: string;
    publicHostname: string | null;
    isPublished: boolean;
    hasUnpublishedChanges: boolean;
    categoryCount: number;
    role: string;
  };
  canEdit: boolean;
}) {
  const { t } = usePanelI18n();
  const [published, setPublished] = useState(restaurant.isPublished);
  const [pending, startTransition] = useTransition();
  const href = publicMenuUrl({
    slug: restaurant.slug,
    publicHostname: restaurant.publicHostname,
    preferApplicationOrigin: process.env.NODE_ENV === "development",
  });
  function publish(next: boolean) {
    setPublished(next);
    startTransition(async () => {
      const result = await togglePublish(restaurant.id, next);
      if (!result.ok) {
        setPublished(!next);
        toast.error(result.error);
      } else {
        toast.success(t(next ? "Published current draft" : "Menu taken offline"));
      }
    });
  }
  return (
    <Card>
      <CardHeader className="space-y-2">
        <div className="restaurant-card-header">
          <div>
            <h2 className="restaurant-card-title">
              {canEdit ? (
                <Link
                  href={`/portal/restaurants/${restaurant.id}`}
                  className="hover:underline"
                >
                  {restaurant.businessName}
                </Link>
              ) : (
                restaurant.businessName
              )}
            </h2>
            <p className="break-words text-sm text-muted-foreground">/{restaurant.slug} · {t(restaurant.role.toLowerCase())}</p>
          </div>
          <Badge variant={published ? "default" : "secondary"}>{t(published ? "Live" : "Offline")}</Badge>
        </div>
        {restaurant.hasUnpublishedChanges && <Badge variant="outline" className="w-fit">{t("Unpublished changes")}</Badge>}
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-muted-foreground">
        <p>{restaurant.categoryCount} {t(restaurant.categoryCount === 1 ? "category" : "categories")}</p>
        {canEdit && (
          <label className="flex items-center gap-2 text-foreground">
            <Switch checked={published} onCheckedChange={publish} disabled={pending} />
            {t("Published")}
          </label>
        )}
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          nativeButton={false}
          render={
            <Link
              href={`/portal-preview/${restaurant.id}?screen=menu`}
              target="_blank"
            />
          }
        >
          <Eye className="size-4" /> {t("Preview draft")}
        </Button>
        {canEdit && (
          <>
            <Button size="sm" variant="secondary" nativeButton={false} render={<Link href={`/portal/restaurants/${restaurant.id}/menu`} />}>
              <LayoutList className="size-4" /> {t("Menu")}
            </Button>
            <Button size="sm" variant="outline" nativeButton={false} render={<Link href={`/portal/restaurants/${restaurant.id}`} />}>
              <Settings className="size-4" /> {t("Settings")}
            </Button>
          </>
        )}
        {published && (
          <Button size="sm" variant="ghost" nativeButton={false} render={<a href={href} target="_blank" rel="noreferrer" />}>
            <ExternalLink className="size-4" /> {t("View live")}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
