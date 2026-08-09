import { redirect } from "next/navigation";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const tienda = params["tienda"];
  if (tienda && !Array.isArray(tienda) && tienda !== "undefined") {
    redirect(`/s/${tienda}`);
  }
  redirect("/login");
}
