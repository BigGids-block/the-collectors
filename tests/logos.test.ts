import { describe, it, expect } from "vitest";
import { logoFor, companyVariants, normalizeLogoName, monogramFor } from "@/lib/logos";

describe("logo matching", () => {
  it("strips campaign parentheticals and matches the brand logo", () => {
    expect(logoFor("Apple (Think Different)").src).toBe("/logos/apple.svg");
    expect(logoFor("Apple China (Three Minutes)").src).toBe("/logos/apple.svg");
    expect(logoFor("Coca-Cola (Small World Machines)").src).toBe("/logos/coca-cola.svg");
    expect(logoFor("Guinness (Never Alone)").src).toBe("/logos/guinness.jpg");
    expect(logoFor("Amul (Kaira District Cooperative Milk Producers' Union)").src).toBe("/logos/amul.png");
  });

  it("keeps exact matches for companies already in the catalog", () => {
    expect(logoFor("Nike").src).toBe("/logos/nike.svg");
    expect(logoFor("Patagonia").src).toBe("/logos/patagonia.svg");
    expect(logoFor("Ford Motor Company").src).toBe("/logos/ford-motor-company.png");
    expect(logoFor("Airbnb").src).toBe("/logos/airbnb.svg");
  });

  it("resolves a brand followed by a market or parent in the name", () => {
    expect(logoFor("Google India (Search: Reunion)").src).toBe("/logos/google.png");
  });

  it("builds a short monogram when no file exists", () => {
    const unknown = logoFor("Completely Unknown Widget Collective");
    expect(unknown.src).toBeNull();
    expect(unknown.monogram).toBe("CUWC");
    expect(monogramFor("The North Star (Frederick Douglass)")).toMatch(/^[A-Z]{1,4}$/);
  });

  it("normalizes punctuation and legal suffixes", () => {
    expect(normalizeLogoName("Coca-Cola Inc.")).toBe("coca cola");
    expect(companyVariants("Apple (Think Different)")).toContain("Apple");
  });
});

  it("resolves Gids's priority examples to real marks", () => {
    expect(logoFor("Bitcoin (P2P Foundation announcement)").src).toBe("/logos/bitcoin.svg");
    expect(logoFor("Ethereum").src).toBe("/logos/ethereum.svg");
    expect(logoFor("California Milk Processor Board").src).toBe("/logos/got-milk.svg");
  });
