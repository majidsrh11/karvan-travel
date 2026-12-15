import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import en from "../../../messages/en.json";
import fa from "../../../messages/fa.json";

const replace = vi.fn();
let currentLocale = "en";

vi.mock("next/navigation", () => ({
  usePathname: () => "/design-system",
  useSearchParams: () => new URLSearchParams("tab=tokens&q=color"),
}));

vi.mock("next-intl", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next-intl")>();
  return {
    ...actual,
    useLocale: () => currentLocale,
  };
});

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/design-system",
}));

import { LocaleSwitcher } from "./locale-switcher";

function renderSwitcher() {
  return render(
    <NextIntlClientProvider locale={currentLocale} messages={currentLocale === "en" ? en : fa}>
      <LocaleSwitcher />
    </NextIntlClientProvider>,
  );
}

describe("LocaleSwitcher", () => {
  beforeEach(() => {
    replace.mockReset();
    currentLocale = "en";
  });

  it("switches language when the other locale button is pressed", async () => {
    const user = userEvent.setup();
    renderSwitcher();

    const faButton = screen.getByRole("button", { name: /فا|Persian/i, hidden: false });
    await user.click(faButton);

    expect(replace).toHaveBeenCalledTimes(1);
    const [href, options] = replace.mock.calls[0];
    expect(options).toEqual({ locale: "fa" });
    expect(href).toContain("/design-system");
  });
});
