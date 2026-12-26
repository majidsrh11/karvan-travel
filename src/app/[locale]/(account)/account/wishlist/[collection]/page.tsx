import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WishlistCollectionView } from "@/components/account/wishlist-collection-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; collection: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "account" });
  return { title: t("wishlist.title"), robots: { index: false } };
}

export function generateStaticParams() {
  return [{ collection: "japan-2027" }];
}

export default async function AccountWishlistCollectionPage({
  params,
}: {
  params: Promise<{ locale: string; collection: string }>;
}) {
  const { locale, collection } = await params;
  setRequestLocale(locale);
  return <WishlistCollectionView slug={collection} />;
}
