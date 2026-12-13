import { notFound, redirect } from "next/navigation";

export default async function ShortLinkPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const { id } = await params;
  const { from } = await searchParams;

  if (!/^\d+$/.test(id)) {
    notFound();
  }

  const suffix = from ? `?from=${encodeURIComponent(from)}` : "";
  redirect(`/g/${id}${suffix}`);
}
