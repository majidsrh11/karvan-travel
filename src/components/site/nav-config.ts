/**
 * Primary navigation for the site header (brief §7.1). Route paths come from
 * the registry in `src/config/routes.ts`; labels come from the `nav` messages
 * namespace so nothing is hard-coded in a component.
 */

export interface NavChild {
  /** Message key under `nav.items`. */
  labelKey: string;
  href: string;
  descriptionKey?: string;
}

export interface NavGroup {
  labelKey: string;
  columns: { titleKey: string; items: NavChild[] }[];
  footerKey?: string;
  footerHref?: string;
}

export interface NavItem {
  labelKey: string;
  href?: string;
  /** Present when the item opens a mega menu. */
  menu?: NavGroup[];
}

export const PRIMARY_NAV: NavItem[] = [
  {
    labelKey: "destinations",
    menu: [
      {
        labelKey: "destinations",
        columns: [
          {
            titleKey: "regions.asia",
            items: [
              { labelKey: "dest.kyoto", href: "/destinations/kyoto", descriptionKey: "dest.kyotoTag" },
              { labelKey: "dest.tokyo", href: "/destinations/tokyo", descriptionKey: "dest.tokyoTag" },
              { labelKey: "dest.bali", href: "/destinations/bali", descriptionKey: "dest.baliTag" },
              { labelKey: "dest.haLongBay", href: "/destinations/ha-long-bay" },
            ],
          },
          {
            titleKey: "regions.europe",
            items: [
              { labelKey: "dest.santorini", href: "/destinations/santorini" },
              { labelKey: "dest.amalfi", href: "/destinations/amalfi-coast" },
              { labelKey: "dest.iceland", href: "/destinations/iceland" },
              { labelKey: "dest.norway", href: "/destinations/norwegian-fjords" },
            ],
          },
          {
            titleKey: "regions.mena",
            items: [
              { labelKey: "dest.isfahan", href: "/destinations/isfahan" },
              { labelKey: "dest.shiraz", href: "/destinations/shiraz" },
              { labelKey: "dest.yazd", href: "/destinations/yazd" },
              { labelKey: "dest.marrakech", href: "/destinations/marrakech" },
            ],
          },
        ],
        footerKey: "viewAllDestinations",
        footerHref: "/destinations",
      },
    ],
  },
  {
    labelKey: "tours",
    menu: [
      {
        labelKey: "tours",
        columns: [
          {
            titleKey: "byDuration.title",
            items: [
              { labelKey: "byDuration.weekend", href: "/tours?maxDays=3" },
              { labelKey: "byDuration.oneWeek", href: "/tours?minDays=6&maxDays=8" },
              { labelKey: "byDuration.twoPlus", href: "/tours?minDays=14" },
            ],
          },
          {
            titleKey: "byGroup.title",
            items: [
              { labelKey: "byGroup.small", href: "/tours?groupType=small-group" },
              { labelKey: "byGroup.private", href: "/tours?groupType=private" },
              { labelKey: "byGroup.family", href: "/tours?groupType=family" },
            ],
          },
          {
            titleKey: "byStyle.title",
            items: [
              { labelKey: "byStyle.signature", href: "/tours?signature=true" },
              { labelKey: "byStyle.deals", href: "/deals" },
              { labelKey: "byStyle.new", href: "/tours?sort=recommended" },
            ],
          },
        ],
        footerKey: "viewAllTours",
        footerHref: "/tours",
      },
    ],
  },
  {
    labelKey: "travelStyles",
    menu: [
      {
        labelKey: "travelStyles",
        columns: [
          {
            titleKey: "styles.title",
            items: [
              { labelKey: "styles.adventure", href: "/travel-styles/adventure" },
              { labelKey: "styles.cultural", href: "/travel-styles/cultural" },
              { labelKey: "styles.beach", href: "/travel-styles/beach" },
              { labelKey: "styles.honeymoon", href: "/travel-styles/honeymoon" },
              { labelKey: "styles.wildlife", href: "/travel-styles/wildlife" },
              { labelKey: "styles.family", href: "/travel-styles/family" },
              { labelKey: "styles.wellness", href: "/travel-styles/wellness" },
              { labelKey: "styles.luxury", href: "/travel-styles/luxury" },
            ],
          },
        ],
        footerKey: "talkToDesigner",
        footerHref: "/plan-a-trip",
      },
    ],
  },
  { labelKey: "deals", href: "/deals" },
  { labelKey: "planATrip", href: "/plan-a-trip" },
  { labelKey: "journal", href: "/journal" },
];

export const HEADER_UTILITIES = {
  wishlist: "/account/wishlist",
  compare: "/compare",
  signIn: "/login",
  planTrip: "/plan-a-trip",
  account: "/account",
  admin: "/admin",
  help: "/help",
} as const;
