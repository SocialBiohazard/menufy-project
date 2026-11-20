import { requireOperator } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPanelI18n } from "@/lib/panel-i18n";
import { panelIntlLocale } from "@/lib/panel-i18n-shared";

const pageSize = 30;

export default async function EnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireOperator();
  const { locale, t } = await getPanelI18n();
  const { page } = await searchParams;
  const count = await prisma.menuEnquiry.count();
  const pageCount = Math.max(1, Math.ceil(count / pageSize));
  const pageNumber = Math.max(1, Math.min(pageCount, Number.parseInt(page ?? "", 10) || 1));
  const enquiries = await prisma.menuEnquiry.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (pageNumber - 1) * pageSize,
    take: pageSize,
    select: { id: true, name: true, business: true, email: true, message: true, createdAt: true },
  });

  return (
    <div className="space-y-6">
      <div className="panel-page-head panel-page-heading">
        <h1>{t("Menu enquiries")}</h1>
        <p className="text-muted-foreground">{t("Requests submitted through the Deniz Ajans homepage.")}</p>
      </div>
      {enquiries.length === 0 && (
        <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">{t("No enquiries yet.")}</p>
      )}
      <ul className="grid gap-4 lg:grid-cols-2">
        {enquiries.map((entry) => (
          <li key={entry.id} className="min-w-0">
            <Card className="h-full">
              <CardHeader>
                <time dateTime={entry.createdAt.toISOString()} className="text-xs text-muted-foreground">
                  {entry.createdAt.toLocaleString(panelIntlLocale(locale), { dateStyle: "medium", timeStyle: "short" })}
                </time>
                <CardTitle><h2 className="break-words">{entry.business}</h2></CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="break-words">{entry.name}</p>
                <a className="break-words underline underline-offset-4" href={"mailto:" + encodeURIComponent(entry.email).replace("%40", "@")}>{entry.email}</a>
                {entry.message && <p className="mt-3 whitespace-pre-wrap break-words border-t pt-3">{entry.message}</p>}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
      {pageCount > 1 && (
        <nav aria-label={t("Enquiry pages")} className="flex flex-wrap items-center gap-4 text-sm">
          {pageNumber > 1 && <a className="underline" href={"?page=" + (pageNumber - 1)}>{t("Previous page")}</a>}
          <span>{pageNumber} / {pageCount}</span>
          {pageNumber < pageCount && <a className="underline" href={"?page=" + (pageNumber + 1)}>{t("Next page")}</a>}
        </nav>
      )}
    </div>
  );
}
