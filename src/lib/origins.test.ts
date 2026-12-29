import { expect, it } from "vitest";
import { localOrigins } from "@/lib/origins";

it("accepts both names of this machine, on the same port", () => {
  const both = ["http://localhost:3000", "http://127.0.0.1:3000"];
  expect(localOrigins("http://localhost:3000")).toEqual(both);
  expect(localOrigins("http://127.0.0.1:3000/")).toEqual(both);
});

it("adds nothing for a public address", () => {
  expect(localOrigins("https://env.example.com")).toEqual([]);
  expect(localOrigins("https://localhost.example.com")).toEqual([]);
});
