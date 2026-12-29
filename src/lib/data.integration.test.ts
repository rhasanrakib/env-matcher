import { randomBytes, randomUUID } from "node:crypto";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import * as data from "@/lib/data";
import { getClient, getCollections, getDb } from "@/lib/db";

// Needs the database from docker-compose.yml. Uses its own throwaway database.
const base = process.env.TEST_MONGODB_URL ?? "mongodb://127.0.0.1:27018";
const OWNER = "owner";
const OTHER = "someone-else";

let projectId: string;
const add = (name = "", content = "A=1") =>
  data.createVersion(OWNER, projectId, { name, note: "", content });
const names = async () =>
  (await data.listVersions(OWNER, projectId)).map((version) => version.name);
const defaultId = async () =>
  (await data.getProject(OWNER, projectId))?.defaultVersionId;

beforeAll(() => {
  vi.stubEnv("MONGODB_URI", `${base}/evm-test-${randomUUID()}`);
  vi.stubEnv("ENV_ENCRYPTION_KEY", randomBytes(32).toString("base64"));
});

afterAll(async () => {
  await getDb().dropDatabase();
  await getClient().close();
});

beforeEach(async () => {
  projectId = await data.createProject(OWNER, {
    name: "App",
    description: "",
    tags: [],
  });
});

describe("version names", () => {
  it("numbers unnamed versions and skips names already in use", async () => {
    await add();
    await add("v3");
    await add();
    expect(await names()).toEqual(["v4", "v3", "v1"]);
  });

  it("rejects a repeated name without using up a number", async () => {
    await add("prod");
    await expect(add("prod")).rejects.toThrow(/already has a version/);
    await add();
    expect(await names()).toEqual(["v2", "prod"]);
  });

  it("gives every version its own name when saved at the same time", async () => {
    await Promise.all(Array.from({ length: 10 }, () => add()));
    expect(new Set(await names()).size).toBe(10);
  });

  it("allows the same name in another project, and blocks renaming onto one", async () => {
    await add("prod");
    const staging = await add("staging");
    await expect(
      data.renameVersion(OWNER, projectId, staging, "prod"),
    ).rejects.toThrow(/already has a version/);

    projectId = await data.createProject(OWNER, {
      name: "Two",
      description: "",
      tags: [],
    });
    await add("prod");
    expect(await names()).toEqual(["prod"]);
  });
});

describe("default version", () => {
  it("is the first version until another one is chosen", async () => {
    const first = await add();
    const second = await add();
    expect(await defaultId()).toBe(first);
    await data.setDefaultVersion(OWNER, projectId, second);
    expect(await defaultId()).toBe(second);
  });

  it("moves to the newest remaining version when deleted, then to none", async () => {
    const first = await add();
    const second = await add();
    const third = await add();
    await data.deleteVersion(OWNER, projectId, first);
    expect(await defaultId()).toBe(third);
    await data.deleteVersion(OWNER, projectId, second);
    expect(await defaultId()).toBe(third);
    await data.deleteVersion(OWNER, projectId, third);
    expect(await defaultId()).toBeNull();
  });

  it("cannot be a version from another project", async () => {
    const version = await add();
    const other = await data.createProject(OWNER, {
      name: "B",
      description: "",
      tags: [],
    });
    await expect(data.setDefaultVersion(OWNER, other, version)).rejects.toThrow(
      "Version not found.",
    );
  });
});

describe("content", () => {
  it("is stored encrypted and reads back unchanged", async () => {
    const content = "# comment\nDB_PASSWORD='hunter2'\n";
    const id = await add("", content);
    const { versions } = await getCollections();
    const stored = JSON.stringify(await versions.find({ note: "" }).toArray());
    expect(stored).not.toMatch(/DB_PASSWORD|hunter2|comment/);
    expect((await data.getVersion(OWNER, projectId, id))?.content).toBe(
      content,
    );
  });

  it("must contain at least one key", async () => {
    await expect(add("", "# nothing here")).rejects.toThrow(/KEY=value/);
  });
});

describe("ownership", () => {
  it("hides projects and versions from other users", async () => {
    const id = await add();
    expect((await data.listProjects(OTHER)).total).toBe(0);
    expect(await data.getProject(OTHER, projectId)).toBeNull();
    expect(await data.listVersions(OTHER, projectId)).toEqual([]);
    expect(await data.getVersion(OTHER, projectId, id)).toBeNull();
    expect(await data.getProject(OWNER, "not-an-id")).toBeNull();
  });

  it("blocks every change by other users", async () => {
    const id = await add();
    const input = { name: "hacked", description: "", tags: [] };
    const attempts = [
      () => data.updateProject(OTHER, projectId, input),
      () => data.deleteProject(OTHER, projectId),
      () =>
        data.createVersion(OTHER, projectId, {
          name: "",
          note: "",
          content: "A=1",
        }),
      () => data.renameVersion(OTHER, projectId, id, "hacked"),
      () => data.setDefaultVersion(OTHER, projectId, id),
      () => data.deleteVersion(OTHER, projectId, id),
    ];
    for (const attempt of attempts) {
      await expect(attempt()).rejects.toThrow("Project not found.");
    }
    expect((await data.getProject(OWNER, projectId))?.name).toBe("App");
    expect(await names()).toEqual(["v1"]);
  });
});

it("deletes a project together with its versions", async () => {
  await add();
  await data.deleteProject(OWNER, projectId);
  expect(await data.getProject(OWNER, projectId)).toBeNull();
  const { projects, versions } = await getCollections();
  const left = (await projects.find().toArray()).map((project) => project._id);
  expect(await versions.countDocuments({ projectId: { $nin: left } })).toBe(0);
});

describe("project list", () => {
  const owner = "list-owner";
  const create = (name: string, tags: string[] = []) =>
    data.createProject(owner, { name, description: "", tags });
  const list = async (options?: Parameters<typeof data.listProjects>[1]) => {
    const result = await data.listProjects(owner, options);
    return { ...result, names: result.projects.map(({ name }) => name) };
  };

  beforeEach(async () => {
    const { projects } = await getCollections();
    await projects.deleteMany({ ownerId: owner });
  });

  it("splits projects into pages without repeats or gaps", async () => {
    const all = Array.from({ length: 25 }, (_, i) => `p${i}`);
    await Promise.all(all.map((name) => create(name)));
    const pages = await Promise.all([1, 2, 3].map((page) => list({ page })));
    expect(pages.map(({ names }) => names.length)).toEqual([12, 12, 1]);
    expect(pages[0]).toMatchObject({ total: 25, pageCount: 3 });
    expect(pages.flatMap(({ names }) => names).sort()).toEqual(all.sort());
  });

  it("falls back to the nearest page that exists", async () => {
    expect(await list({ page: 5 })).toMatchObject({ page: 1, pageCount: 1 });
    await create("only");
    expect(await list({ page: 5 })).toMatchObject({ page: 1, names: ["only"] });
    expect(await list({ page: 0 })).toMatchObject({ page: 1, names: ["only"] });
  });

  it("finds projects that have all the chosen tags", async () => {
    await create("both", ["api", "prod"]);
    await create("one", ["api"]);
    await create("none");
    expect((await list({ tags: ["api"] })).names.sort()).toEqual([
      "both",
      "one",
    ]);
    expect((await list({ tags: ["prod", "api"] })).names).toEqual(["both"]);
    expect((await list({ tags: ["missing"] })).total).toBe(0);
    expect(await data.listTags(owner)).toEqual(["api", "prod"]);
    expect(await data.listTags(OTHER)).toEqual([]);
  });

  it("replaces tags on edit", async () => {
    const id = await create("app", ["old", "keep"]);
    const input = { name: "app", description: "", tags: ["keep", "new"] };
    await data.updateProject(owner, id, input);
    expect((await data.getProject(owner, id))?.tags).toEqual(["keep", "new"]);
    expect(await data.listTags(owner)).toEqual(["keep", "new"]);
  });

  it("reads projects saved before tags existed", async () => {
    const id = await create("old");
    const { projects } = await getCollections();
    await projects.updateOne({ ownerId: owner }, { $unset: { tags: "" } });
    expect((await data.getProject(owner, id))?.tags).toEqual([]);
    expect((await list()).names).toEqual(["old"]);
    expect(await data.listTags(owner)).toEqual([]);
  });
});

describe("groups", () => {
  const owner = "group-owner";
  const project = (name: string, by = owner) =>
    data.createProject(by, { name, description: "", tags: [] });
  const group = (name: string, projectIds: string[] = []) =>
    data.createGroup(owner, { name, description: "", projectIds });
  const members = async (id: string) =>
    (await data.listProjects(owner, { groupId: id })).projects
      .map((member) => member.id)
      .sort();

  beforeEach(async () => {
    const { projects, groups } = await getCollections();
    await projects.deleteMany({ ownerId: owner });
    await groups.deleteMany({ ownerId: owner });
  });

  it("holds several projects and counts them", async () => {
    const [a, b] = [await project("a"), await project("b")];
    await project("ungrouped");
    const id = await group("team", [a, b]);
    await group("empty");
    expect(await members(id)).toEqual([a, b].sort());
    expect(
      (await data.listGroups(owner)).map((g) => [g.name, g.projectCount]),
    ).toEqual([
      ["empty", 0],
      ["team", 2],
    ]);
  });

  it("moves a project instead of keeping it in two groups", async () => {
    const [a, b] = [await project("a"), await project("b")];
    const first = await group("first", [a, b]);
    const second = await group("second", [b]);
    expect(await members(first)).toEqual([a]);
    expect(await members(second)).toEqual([b]);

    const input = { name: "second", description: "", projectIds: [a, b] };
    await data.updateGroup(owner, second, input);
    expect(await members(first)).toEqual([]);
    expect(await data.listProjectOptions(owner)).toEqual([
      { id: a, name: "a", group: { id: second, name: "second" } },
      { id: b, name: "b", group: { id: second, name: "second" } },
    ]);
  });

  it("keeps the group when a project is edited", async () => {
    const a = await project("a");
    const id = await group("team", [a]);
    const input = { name: "renamed", description: "", tags: [] };
    await data.updateProject(owner, a, input);
    expect(await members(id)).toEqual([a]);
  });

  it("replaces members on edit and removes a single one", async () => {
    const [a, b, c] = [
      await project("a"),
      await project("b"),
      await project("c"),
    ];
    const id = await group("team", [a]);
    await data.updateGroup(owner, id, {
      name: "renamed",
      description: "",
      projectIds: [b, c],
    });
    expect((await data.getGroup(owner, id))?.name).toBe("renamed");
    await data.removeProjectFromGroup(owner, id, b);
    expect(await members(id)).toEqual([c]);
    expect(await data.getProject(owner, b)).not.toBeNull();
  });

  it("drops a deleted project, but deleting a group keeps its projects", async () => {
    const [a, b] = [await project("a"), await project("b")];
    const id = await group("team", [a, b]);
    await data.deleteProject(owner, a);
    expect(await members(id)).toEqual([b]);
    await data.deleteGroup(owner, id);
    expect(await data.getGroup(owner, id)).toBeNull();
    expect(await data.listProjectOptions(owner)).toEqual([
      { id: b, name: "b", group: null },
    ]);
  });

  it("rejects a repeated name, but only for the same user", async () => {
    await group("team");
    const other = await group("other");
    const input = { name: "team", description: "", projectIds: [] };
    await expect(group("team")).rejects.toThrow(/already have a group/);
    await expect(data.updateGroup(owner, other, input)).rejects.toThrow(
      /already have a group/,
    );
    await data.createGroup(OTHER, input);
  });

  it("ignores projects of other users and unknown ids", async () => {
    const foreign = await project("secret", OTHER);
    const own = await project("own");
    const id = await group("team", [foreign, own, own, "nonsense"]);
    expect(await members(id)).toEqual([own]);
    expect(
      (await data.listProjectOptions(OTHER)).find(({ id }) => id === foreign),
    ).toEqual({ id: foreign, name: "secret", group: null });
  });

  it("is hidden from other users, who cannot change it", async () => {
    const own = await project("own");
    const id = await group("private", [own]);
    expect(await data.getGroup("stranger", id)).toBeNull();
    expect(await data.listGroups("stranger")).toEqual([]);
    expect(await data.listProjectOptions("stranger")).toEqual([]);
    const input = { name: "hacked", description: "", projectIds: [] };
    for (const attempt of [
      () => data.updateGroup("stranger", id, input),
      () => data.removeProjectFromGroup("stranger", id, own),
      () => data.deleteGroup("stranger", id),
    ]) {
      await expect(attempt()).rejects.toThrow("Group not found.");
    }
    expect(await members(id)).toEqual([own]);
  });
});
