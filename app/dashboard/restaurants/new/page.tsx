import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { NewRestaurantForm } from "@/components/admin/NewRestaurantForm";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";

export default function NewRestaurantPage() {
  return (
    <div className="max-w-2xl space-y-5">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back
      </Link>
      <div className="panel-page-head panel-page-heading"><h1>New restaurant</h1></div>
      <Card>
        <CardHeader>
          <CardDescription>
            Start with the basics — you can configure everything else after.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NewRestaurantForm />
        </CardContent>
      </Card>
    </div>
  );
}
