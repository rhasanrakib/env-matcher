"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import * as data from "@/lib/data";
import { MAX_ENV_BYTES } from "@/lib/limits";
import { requireUser } from "@/lib/session";
import { MAX_TAG_LENGTH, MAX_TAGS, normalizeTags } from "@/lib/tags";

export type ActionResult<T = null> =
  { ok: true; data: T } | { ok: false; error: string };

const id = z.string().max(64);
const description = z
  .string()
  .trim()
  .max(300, "Description can be at most 300 characters.");
const versionName = z
  .string()
  .trim()
  .max(80, "Version name can be at most 80 characters.");
const requiredVersionName = versionName.min(1, "Enter a version name.");
const projectInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a project name.")
    .max(80, "Project name can be at most 80 characters."),
  description,
  tags: z
    .array(z.string().max(1000))
    .max(100)
    .transform(normalizeTags)
    .pipe(
      z
        .array(
          z
            .string()
            .max(
              MAX_TAG_LENGTH,
              `A tag can be at most ${MAX_TAG_LENGTH} characters.`,
            ),
        )
        .max(MAX_TAGS, `A project can have at most ${MAX_TAGS} tags.`),
    ),
});
const versionInput = z.object({
  name: versionName,
  note: z.string().trim().max(300, "Note can be at most 300 characters."),
  content: z
    .string()
    .refine((text) => Buffer.byteLength(text) <= MAX_ENV_BYTES, {
      message: "The env file can be at most 256 KB.",
    }),
});

const groupInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a group name.")
    .max(80, "Group name can be at most 80 characters."),
  description,
  projectIds: z.array(id).max(5000),
});

/** Actions are public endpoints: check the user and the input on every call. */
async function run<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  work: (ownerId: string, input: z.output<S>) => Promise<T>,
  { readOnly = false } = {},
): Promise<ActionResult<T>> {
  const user = await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }
  try {
    const result = await work(user.id, parsed.data);
    if (!readOnly) refresh();
    return { ok: true, data: result };
  } catch (error) {
    if (error instanceof data.UserError) {
      return { ok: false, error: error.message };
    }
    console.error(error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export async function createProject(input: z.input<typeof projectInput>) {
  return run(projectInput, input, data.createProject);
}

export async function updateProject(
  projectId: string,
  input: z.input<typeof projectInput>,
) {
  return run(z.tuple([id, projectInput]), [projectId, input], (owner, args) =>
    data.updateProject(owner, ...args),
  );
}

export async function deleteProject(projectId: string) {
  return run(id, projectId, data.deleteProject);
}

export async function createVersion(
  projectId: string,
  input: z.input<typeof versionInput>,
) {
  return run(z.tuple([id, versionInput]), [projectId, input], (owner, args) =>
    data.createVersion(owner, ...args),
  );
}

export async function getVersionContent(projectId: string, versionId: string) {
  return run(
    z.tuple([id, id]),
    [projectId, versionId],
    async (owner, args) => {
      const version = await data.getVersion(owner, ...args);
      if (!version) throw new data.UserError("Version not found.");
      return version.content;
    },
    { readOnly: true },
  );
}

export async function renameVersion(
  projectId: string,
  versionId: string,
  name: string,
) {
  return run(
    z.tuple([id, id, requiredVersionName]),
    [projectId, versionId, name],
    (owner, args) => data.renameVersion(owner, ...args),
  );
}

export async function setDefaultVersion(projectId: string, versionId: string) {
  return run(z.tuple([id, id]), [projectId, versionId], (owner, args) =>
    data.setDefaultVersion(owner, ...args),
  );
}

export async function deleteVersion(projectId: string, versionId: string) {
  return run(z.tuple([id, id]), [projectId, versionId], (owner, args) =>
    data.deleteVersion(owner, ...args),
  );
}

export async function createGroup(input: z.input<typeof groupInput>) {
  return run(groupInput, input, data.createGroup);
}

export async function updateGroup(
  groupId: string,
  input: z.input<typeof groupInput>,
) {
  return run(z.tuple([id, groupInput]), [groupId, input], (owner, args) =>
    data.updateGroup(owner, ...args),
  );
}

export async function removeProjectFromGroup(
  groupId: string,
  projectId: string,
) {
  return run(z.tuple([id, id]), [groupId, projectId], (owner, args) =>
    data.removeProjectFromGroup(owner, ...args),
  );
}

export async function deleteGroup(groupId: string) {
  return run(id, groupId, data.deleteGroup);
}
