import "server-only";
import { MongoClient, type Collection, type Db, type ObjectId } from "mongodb";
import { requireEnv } from "@/lib/env";

export type ProjectDoc = {
  _id: ObjectId;
  ownerId: string;
  name: string;
  description: string;
  /** Missing on projects saved before tags existed. */
  tags?: string[];
  /** Kept here, not on the group, so a project can never be in two groups. */
  groupId?: ObjectId | null;
  defaultVersionId: ObjectId | null;
  /** Number of the last version created; the source of automatic names. */
  versionSeq: number;
  createdAt: Date;
  updatedAt: Date;
};

export type VersionDoc = {
  _id: ObjectId;
  projectId: ObjectId;
  name: string;
  note: string;
  /** Encrypted env file, see crypto.ts. */
  content: string;
  keyCount: number;
  createdAt: Date;
};

export type GroupDoc = {
  _id: ObjectId;
  ownerId: string;
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
};

// Kept on globalThis so dev reloads reuse one connection pool.
const store = globalThis as typeof globalThis & {
  __mongoClient?: MongoClient;
};

// Not on globalThis: a dev reload of this file should pick up new indexes.
let indexes: Promise<unknown> | undefined;

export function getClient(): MongoClient {
  return (store.__mongoClient ??= new MongoClient(requireEnv("MONGODB_URI"), {
    serverSelectionTimeoutMS: 5000,
  }));
}

export function getDb(): Db {
  return getClient().db();
}

export async function getCollections(): Promise<{
  projects: Collection<ProjectDoc>;
  versions: Collection<VersionDoc>;
  groups: Collection<GroupDoc>;
}> {
  const db = getDb();
  const projects = db.collection<ProjectDoc>("projects");
  const versions = db.collection<VersionDoc>("versions");
  const groups = db.collection<GroupDoc>("groups");

  indexes ??= Promise.all([
    projects.createIndex({ ownerId: 1 }),
    versions.createIndex({ projectId: 1, name: 1 }, { unique: true }),
    groups.createIndex({ ownerId: 1, name: 1 }, { unique: true }),
  ]).catch((error) => {
    // Let the next request try again.
    indexes = undefined;
    throw error;
  });
  await indexes;

  return { projects, versions, groups };
}
