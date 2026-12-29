import { expect, it } from "vitest";
import { normalizeTags } from "@/lib/tags";

it("cleans, splits and de-duplicates tags, keeping their order", () => {
  expect(
    normalizeTags([" Prod ", "api,  Back   End", "prod", "", ",", "বাংলা"]),
  ).toEqual(["prod", "api", "back end", "বাংলা"]);
});
