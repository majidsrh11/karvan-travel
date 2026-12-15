import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Logo } from "./logo";

describe("Logo", () => {
  it.each(["full", "mark", "mono", "inverted"] as const)(
    "renders the %s variant as an accessible image",
    (variant) => {
      render(<Logo variant={variant} />);
      expect(screen.getByRole("img", { name: "Karvan" })).toBeInTheDocument();
    },
  );

  it("shows the wordmark only on variants that include it", () => {
    const { container: full } = render(<Logo variant="full" />);
    expect(full.querySelector("text")?.textContent).toBe("Karvan");

    const { container: mark } = render(<Logo variant="mark" />);
    expect(mark.querySelector("text")).toBeNull();
  });
});
