import "server-only";
import { MongoServerError, ObjectId, type Filter } from "mongodb";
import { decrypt, encrypt } from "@/lib/crypto";
import {
  getCollections,
  type GroupDoc,
  type ProjectDoc,
  type VersionDoc,
} from "@/lib/db";
import { parseEnv } from "@/lib/env-diff";

// Every function takes the signed-in user's id and only touches their projects.

/** An error whose message is safe to show to the user. */
export class UserError extends Error {}

export type Project = {
  id: string;
  name: string;
  description: string;
  tags: string[];
  defaultVersionId: string | null;
  updatedAt: Date;
};

export type ProjectInput = Pick<Project, "name" | "description" | "tags">;

export type Version = {
  id: string;
  name: string;
  note: string;
  keyCount: number;
  createdAt: Date;
};

export type Group = {
  id: string;
  name: string;
  description: string;
};

export type GroupInput = Omit<Group, "id"> & { projectIds: string[] };

export type ProjectOption = {
  id: string;
  name: string;
  group: { id: string; name: string } | null;
};

export const PROJECTS_PER_PAGE = 12;

const NEWEST_FIRST = { createdAt: -1, _id: -1 } as const;

function toObjectId(id: string): ObjectId | null {
  return /^[0-9a-f]{24}$/i.test(id) ? new ObjectId(id) : null;
}

function toObjectIds(ids: string[]): ObjectId[] {
  return ids.map(toObjectId).filter((id) => id !== null);
}

function toProject(doc: ProjectDoc): Project {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
    description: doc.description,
    tags: doc.tags ?? [],
    defaultVersionId: doc.defaultVersionId?.toHexString() ?? null,
    updatedAt: doc.updatedAt,
  };
}

function toVersion(doc: Omit<VersionDoc, "content">): Version {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
    note: doc.note,
    keyCount: doc.keyCount,
    createdAt: doc.createdAt,
  };
}

function isDuplicateKey(error: unknown): boolean {
  return error instanceof MongoServerError && error.code === 11000;
}

function nameTaken(name: string): UserError {
  return new UserError(`This project already has a version named "${name}".`);
}

async function findProject(ownerId: string, projectId: string) {
  const _id = toObjectId(projectId);
  if (!_id) return null;
  const { projects } = await getCollections();
  return projects.findOne({ _id, ownerId });
}

async function requireProject(ownerId: string, projectId: string) {
  const project = await findProject(ownerId, projectId);
  if (!project) throw new UserError("Project not found.");
  return project;
}

/** Finds a version only through a project the user owns. */
async function requireVersion(
  ownerId: string,
  projectId: string,
  versionId: string,
) {
  const project = await requireProject(ownerId, projectId);
  const { versions } = await getCollections();
  const _id = toObjectId(versionId);
  const version =
    _id && (await versions.findOne({ _id, projectId: project._id }));
  if (!version) throw new UserError("Version not found.");
  return { project, version };
}

/**
 * One page of projects, last updated first. With several tags, a project must
 * have all of them. A page past the end gives the last page.
 */
export async function listProjects(
  ownerId: string,
  {
    page = 1,
    tags = [],
    groupId,
  }: { page?: number; tags?: string[]; groupId?: string } = {},
): Promise<{
  projects: (Project & { versionCount: number })[];
  total: number;
  page: number;
  pageCount: number;
}> {
  const { projects, versions } = await getCollections();
  const filter: Filter<ProjectDoc> = { ownerId };
  if (tags.length > 0) filter.tags = { $all: tags };
  if (groupId) filter.groupId = new ObjectId(groupId);

  const total = await projects.countDocuments(filter);
  const pageCount = Math.max(1, Math.ceil(total / PROJECTS_PER_PAGE));
  const currentPage = Math.min(Math.max(1, page), pageCount);

  const docs = await projects
    .find(filter)
    // _id settles ties, so no project repeats or goes missing between pages.
    .sort({ updatedAt: -1, _id: -1 })
    .skip((currentPage - 1) * PROJECTS_PER_PAGE)
    .limit(PROJECTS_PER_PAGE)
    .toArray();
  const counts = await versions
    .aggregate<{ _id: ObjectId; count: number }>([
      { $match: { projectId: { $in: docs.map((doc) => doc._id) } } },
      { $group: { _id: "$projectId", count: { $sum: 1 } } },
    ])
    .toArray();
  const countById = new Map(
    counts.map(({ _id, count }) => [_id.toHexString(), count]),
  );
  return {
    projects: docs.map((doc) => ({
      ...toProject(doc),
      versionCount: countById.get(doc._id.toHexString()) ?? 0,
    })),
    total,
    page: currentPage,
    pageCount,
  };
}

/** Every tag the user has on any project, in alphabetical order. */
export async function listTags(ownerId: string): Promise<string[]> {
  const { projects } = await getCollections();
  const tags = await projects.distinct("tags", { ownerId });
  return tags
    .filter((tag) => tag !== undefined)
    .sort((a, b) => a.localeCompare(b));
}

export async function getProject(
  ownerId: string,
  projectId: string,
): Promise<Project | null> {
  const doc = await findProject(ownerId, projectId);
  return doc && toProject(doc);
}

export async function createProject(
  ownerId: string,
  input: ProjectInput,
): Promise<string> {
  const { projects } = await getCollections();
  const now = new Date();
  const { insertedId } = await projects.insertOne({
    _id: new ObjectId(),
    ownerId,
    ...input,
    defaultVersionId: null,
    versionSeq: 0,
    createdAt: now,
    updatedAt: now,
  });
  return insertedId.toHexString();
}

export async function updateProject(
  ownerId: string,
  projectId: string,
  input: ProjectInput,
): Promise<void> {
  const { _id } = await requireProject(ownerId, projectId);
  const { projects } = await getCollections();
  await projects.updateOne(
    { _id },
    { $set: { ...input, updatedAt: new Date() } },
  );
}

export async function deleteProject(
  ownerId: string,
  projectId: string,
): Promise<void> {
  const { _id } = await requireProject(ownerId, projectId);
  const { projects, versions } = await getCollections();
  // Versions first: if this stops halfway, the project is still there to retry.
  await versions.deleteMany({ projectId: _id });
  await projects.deleteOne({ _id });
}

/** Newest first. Env content is not loaded. */
export async function listVersions(
  ownerId: string,
  projectId: string,
): Promise<Version[]> {
  const project = await findProject(ownerId, projectId);
  if (!project) return [];
  const { versions } = await getCollections();
  const docs = await versions
    .find({ projectId: project._id })
    .project<Omit<VersionDoc, "content">>({ content: 0 })
    .sort(NEWEST_FIRST)
    .toArray();
  return docs.map(toVersion);
}

export async function getVersion(
  ownerId: string,
  projectId: string,
  versionId: string,
): Promise<(Version & { content: string }) | null> {
  const project = await findProject(ownerId, projectId);
  const _id = toObjectId(versionId);
  if (!project || !_id) return null;
  const { versions } = await getCollections();
  const doc = await versions.findOne({ _id, projectId: project._id });
  return (
    doc && {
      ...toVersion(doc),
      content: decrypt(doc.content, doc._id.toHexString()),
    }
  );
}

/** A blank name becomes "v" plus the next free number. */
export async function createVersion(
  ownerId: string,
  projectId: string,
  input: { name: string; note: string; content: string },
): Promise<string> {
  const keyCount = Object.keys(parseEnv(input.content)).length;
  if (keyCount === 0) {
    throw new UserError("No KEY=value lines were found in this env.");
  }

  const project = await requireProject(ownerId, projectId);
  const { projects, versions } = await getCollections();

  // Checked before taking a number, so a rejected name does not use one up.
  // The unique index still catches two requests racing for the same name.
  if (
    input.name &&
    (await versions.findOne({ projectId: project._id, name: input.name }))
  ) {
    throw nameTaken(input.name);
  }

  for (;;) {
    const updated = await projects.findOneAndUpdate(
      { _id: project._id },
      { $inc: { versionSeq: 1 }, $set: { updatedAt: new Date() } },
      { returnDocument: "after" },
    );
    if (!updated) throw new UserError("Project not found.");

    const _id = new ObjectId();
    const name = input.name || `v${updated.versionSeq}`;
    try {
      await versions.insertOne({
        _id,
        projectId: project._id,
        name,
        note: input.note,
        content: encrypt(input.content, _id.toHexString()),
        keyCount,
        createdAt: new Date(),
      });
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
      if (input.name) throw nameTaken(name);
      continue; // Someone already used this automatic name; take the next one.
    }

    await projects.updateOne(
      { _id: project._id, defaultVersionId: null },
      { $set: { defaultVersionId: _id } },
    );
    return _id.toHexString();
  }
}

export async function renameVersion(
  ownerId: string,
  projectId: string,
  versionId: string,
  name: string,
): Promise<void> {
  const { version } = await requireVersion(ownerId, projectId, versionId);
  const { versions } = await getCollections();
  try {
    await versions.updateOne({ _id: version._id }, { $set: { name } });
  } catch (error) {
    throw isDuplicateKey(error) ? nameTaken(name) : error;
  }
}

export async function setDefaultVersion(
  ownerId: string,
  projectId: string,
  versionId: string,
): Promise<void> {
  const { project, version } = await requireVersion(
    ownerId,
    projectId,
    versionId,
  );
  const { projects } = await getCollections();
  await projects.updateOne(
    { _id: project._id },
    { $set: { defaultVersionId: version._id, updatedAt: new Date() } },
  );
}

export async function deleteVersion(
  ownerId: string,
  projectId: string,
  versionId: string,
): Promise<void> {
  const { project, version } = await requireVersion(
    ownerId,
    projectId,
    versionId,
  );
  const { projects, versions } = await getCollections();

  // Move the default away first, so it never points at a deleted version.
  const others: Filter<VersionDoc> = {
    projectId: project._id,
    _id: { $ne: version._id },
  };
  const newest = await versions.findOne(others, { sort: NEWEST_FIRST });
  await projects.updateOne(
    { _id: project._id, defaultVersionId: version._id },
    { $set: { defaultVersionId: newest?._id ?? null } },
  );
  await versions.deleteOne({ _id: version._id });
}

function toGroup(doc: GroupDoc): Group {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
    description: doc.description,
  };
}

async function findGroup(ownerId: string, groupId: string) {
  const _id = toObjectId(groupId);
  if (!_id) return null;
  const { groups } = await getCollections();
  return groups.findOne({ _id, ownerId });
}

async function requireGroup(ownerId: string, groupId: string) {
  const group = await findGroup(ownerId, groupId);
  if (!group) throw new UserError("Group not found.");
  return group;
}

/**
 * Makes these projects the group's only members. Projects in another group
 * move here. Ids that are not the user's own projects are ignored.
 */
async function setGroupProjects(
  ownerId: string,
  groupId: ObjectId,
  projectIds: string[],
): Promise<void> {
  const { projects } = await getCollections();
  const ids = toObjectIds(projectIds);
  await projects.updateMany(
    { ownerId, groupId, _id: { $nin: ids } },
    { $set: { groupId: null } },
  );
  await projects.updateMany(
    { ownerId, _id: { $in: ids } },
    { $set: { groupId } },
  );
}

function groupNameTaken(name: string): UserError {
  return new UserError(`You already have a group named "${name}".`);
}

export async function listGroups(
  ownerId: string,
): Promise<(Group & { projectCount: number })[]> {
  const { groups, projects } = await getCollections();
  const [docs, counts] = await Promise.all([
    groups.find({ ownerId }).toArray(),
    projects
      .aggregate<{ _id: ObjectId | null; count: number }>([
        { $match: { ownerId } },
        { $group: { _id: "$groupId", count: { $sum: 1 } } },
      ])
      .toArray(),
  ]);
  const countById = new Map(
    counts.map(({ _id, count }) => [_id?.toHexString(), count]),
  );
  return docs
    .map((doc) => ({
      ...toGroup(doc),
      projectCount: countById.get(doc._id.toHexString()) ?? 0,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Every project with its current group, for choosing a group's members. */
export async function listProjectOptions(
  ownerId: string,
): Promise<ProjectOption[]> {
  const { groups, projects } = await getCollections();
  const [groupDocs, projectDocs] = await Promise.all([
    groups.find({ ownerId }).toArray(),
    projects
      .find({ ownerId })
      .project<Pick<ProjectDoc, "_id" | "name" | "groupId">>({
        name: 1,
        groupId: 1,
      })
      .toArray(),
  ]);
  const groupById = new Map(
    groupDocs.map(({ _id, name }) => {
      const id = _id.toHexString();
      return [id, { id, name }];
    }),
  );
  return projectDocs
    .map(({ _id, name, groupId }) => ({
      id: _id.toHexString(),
      name,
      group: groupById.get(groupId?.toHexString() ?? "") ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getGroup(
  ownerId: string,
  groupId: string,
): Promise<Group | null> {
  const doc = await findGroup(ownerId, groupId);
  return doc && toGroup(doc);
}

export async function createGroup(
  ownerId: string,
  { projectIds, ...fields }: GroupInput,
): Promise<string> {
  const { groups } = await getCollections();
  const _id = new ObjectId();
  const now = new Date();
  try {
    await groups.insertOne({
      _id,
      ownerId,
      ...fields,
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    throw isDuplicateKey(error) ? groupNameTaken(fields.name) : error;
  }
  await setGroupProjects(ownerId, _id, projectIds);
  return _id.toHexString();
}

export async function updateGroup(
  ownerId: string,
  groupId: string,
  { projectIds, ...fields }: GroupInput,
): Promise<void> {
  const { _id } = await requireGroup(ownerId, groupId);
  const { groups } = await getCollections();
  try {
    await groups.updateOne(
      { _id },
      { $set: { ...fields, updatedAt: new Date() } },
    );
  } catch (error) {
    throw isDuplicateKey(error) ? groupNameTaken(fields.name) : error;
  }
  await setGroupProjects(ownerId, _id, projectIds);
}

/** The project itself is kept. */
export async function removeProjectFromGroup(
  ownerId: string,
  groupId: string,
  projectId: string,
): Promise<void> {
  const group = await requireGroup(ownerId, groupId);
  const project = await requireProject(ownerId, projectId);
  const { projects } = await getCollections();
  await projects.updateOne(
    { _id: project._id, groupId: group._id },
    { $set: { groupId: null } },
  );
}

/** Projects in the group are kept, without a group. */
export async function deleteGroup(
  ownerId: string,
  groupId: string,
): Promise<void> {
  const { _id } = await requireGroup(ownerId, groupId);
  const { groups } = await getCollections();
  await setGroupProjects(ownerId, _id, []);
  await groups.deleteOne({ _id });
}
