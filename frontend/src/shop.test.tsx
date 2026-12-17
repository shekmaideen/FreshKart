// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { render, fireEvent, screen } from "@testing-library/react";
import { Product } from "./shop";
it("prices a 750g pack and adds its selected weight", () => {
  const p = { price: 24000, minimum: 250, stock: 1000, name: "Wings" },
    add = vi.fn();
  render(<Product p={p} add={add} details={() => {}} />);
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "750" } });
  expect(screen.getByText("₹180")).toBeTruthy();
  fireEvent.click(screen.getByText("Add to cart"));
  expect(add).toHaveBeenCalledWith(p, 750);
});
