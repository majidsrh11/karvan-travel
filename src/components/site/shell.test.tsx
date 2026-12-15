import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import en from "../../../messages/en.json";
import enShell from "../../../messages/en.shell.json";

vi.mock("@/i18n/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light", setTheme: vi.fn() }),
}));

vi.mock("@/lib/api/client", () => ({
  api: {
    destinations: { list: async () => [] },
    tours: { list: async () => ({ items: [], total: 0, page: 1, pageSize: 12 }) },
  },
}));

import { MobileMenu } from "./mobile-menu";
import { useOverlayStore } from "@/stores/overlay-store";
import { useCurrencyStore } from "@/stores/currency-store";
import { HeaderUtilities } from "./header-utilities";

const messages = { ...en, ...enShell };

function renderWithIntl(ui: React.ReactNode) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe("MobileMenu", () => {
  beforeEach(() => {
    useOverlayStore.setState({ mobileMenuOpen: false });
  });

  it("renders nothing while closed", () => {
    renderWithIntl(<MobileMenu />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens as a dialog and closes on Escape", async () => {
    const user = userEvent.setup();
    renderWithIntl(<MobileMenu />);

    useOverlayStore.setState({ mobileMenuOpen: true });
    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("expands a mega-menu group with a disclosed submenu", async () => {
    const user = userEvent.setup();
    renderWithIntl(<MobileMenu />);
    useOverlayStore.setState({ mobileMenuOpen: true });

    const trigger = await screen.findByRole("button", { name: /Destinations/i });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });
});

describe("HeaderUtilities currency popover", () => {
  beforeEach(() => {
    useCurrencyStore.setState({ currency: null });
  });

  afterEach(() => {
    useCurrencyStore.setState({ currency: null });
  });

  it("shows the default currency and switches it from the popover", async () => {
    const user = userEvent.setup();
    renderWithIntl(<HeaderUtilities />);

    const trigger = screen.getByRole("button", { name: /Currency/i });
    expect(trigger).toHaveTextContent("USD");

    await user.click(trigger);
    const option = await screen.findByRole("button", { name: /Euro/i });
    await user.click(option);

    expect(useCurrencyStore.getState().currency).toBe("EUR");
  });

  it("is dismissible with Escape", async () => {
    const user = userEvent.setup();
    renderWithIntl(<HeaderUtilities />);
    await user.click(screen.getByRole("button", { name: /Currency/i }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
