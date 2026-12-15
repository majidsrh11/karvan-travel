import { faker } from "@faker-js/faker";
import type { Agent, Guide, Staff, Supplier } from "@/lib/schemas";
import { SEED } from "./build-catalog";
import { DEMO_ADMIN_ID } from "./build-people";
import { daysAgoISO } from "./dates";

const DEST_IDS = ["kyoto", "isfahan", "maasai-mara", "santorini", "ha-long-bay"];

export function buildPartners() {
  faker.seed(SEED + 5);

  const suppliers: Supplier[] = Array.from({ length: 25 }, (_, index) => ({
    id: `sup-${index + 1}`,
    name:
      ["Ryokan Higashiyama", "Abbasi Caravanserai", "Mara Tented Camp", "Caldera Cave Suites", "Lan Ha Junk"][
        index % 5
      ] + (index > 4 ? ` ${index}` : ""),
    type: ["hotel", "transport", "activity", "restaurant"][index % 4] as Supplier["type"],
    destinationId: DEST_IDS[index % 5],
    rating: Math.round((3.6 + (index % 7) * 0.2) * 10) / 10,
    contactEmail: `partner${index + 1}@example.com`,
    paymentTerms: ["Net 30", "Net 45", "On arrival"][index % 3],
    contractEnds: `2027-0${(index % 9) + 1}-15`,
    active: index % 9 !== 0,
  }));

  const guides: Guide[] = Array.from({ length: 18 }, (_, index) => ({
    id: `guide-${index + 1}`,
    name: faker.person.fullName(),
    languages:
      index % 3 === 0 ? ["en", "fa"] : index % 3 === 1 ? ["en", "ja"] : ["en", "es"],
    destinationId: DEST_IDS[index % 5],
    rating: Math.round((4.2 + (index % 8) * 0.1) * 10) / 10,
    tripsLed: faker.number.int({ min: 4, max: 180 }),
    active: true,
  }));

  const agents: Agent[] = Array.from({ length: 12 }, (_, index) => ({
    id: `agent-${index + 1}`,
    name: faker.person.fullName(),
    company: ["Silk Road Travel", "Nomad Partners", "Fars Voyages", "Atlas Agents"][index % 4],
    commissionPercent: 8 + (index % 5),
    bookingsCount: faker.number.int({ min: 2, max: 60 }),
    payoutPendingCents: faker.number.int({ min: 0, max: 900_000 }),
    active: true,
  }));

  const staff: Staff[] = [
    {
      id: DEMO_ADMIN_ID,
      name: "Daniel Rezaei",
      email: "daniel@karvanjourneys.example",
      role: "admin",
      status: "active",
      twoFactor: true,
      lastActiveAt: daysAgoISO(0),
    },
    {
      id: "staff-mahsa",
      name: "Mahsa Karimi",
      email: "mahsa@karvanjourneys.example",
      role: "operations",
      status: "active",
      twoFactor: true,
      lastActiveAt: daysAgoISO(1),
    },
    {
      id: "staff-nima",
      name: "Nima Rad",
      email: "nima@karvanjourneys.example",
      role: "sales-agent",
      status: "active",
      twoFactor: false,
      lastActiveAt: daysAgoISO(2),
    },
    {
      id: "staff-elena",
      name: "Elena Petrova",
      email: "elena@karvanjourneys.example",
      role: "finance",
      status: "active",
      twoFactor: true,
      lastActiveAt: daysAgoISO(0),
    },
    {
      id: "staff-yuki",
      name: "Yuki Tanaka",
      email: "yuki@karvanjourneys.example",
      role: "content-editor",
      status: "invited",
      twoFactor: false,
      lastActiveAt: daysAgoISO(9),
    },
  ];

  return { suppliers, guides, agents, staff };
}
