import { VirtualNexusFile } from './fileFormats';

export interface KnowledgeNode {
  id: string;
  name: string;
  ext: string;
  folder: string;
  dependentsCount: number;
  missingDependencies: string[];
}

export interface KnowledgeEdge {
  fromId: string;
  toName: string;
  resolved: boolean;
}

export interface KnowledgeGraphReport {
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
  missingDependencies: { fileName: string; missingDep: string }[];
  orphanFiles: string[];
  duplicateHashes: { hash: string; files: string[] }[];
}

export function buildKnowledgeGraph(files: VirtualNexusFile[]): KnowledgeGraphReport {
  const byName = new Map<string, VirtualNexusFile>();
  const hashGroups = new Map<string, string[]>();

  for (const f of files) {
    byName.set(f.name, f);
    const list = hashGroups.get(f.hash) ?? [];
    list.push(f.name);
    hashGroups.set(f.hash, list);
  }

  const dependentsCountMap = new Map<string, number>();
  const edges: KnowledgeEdge[] = [];
  const missingDependencies: { fileName: string; missingDep: string }[] = [];

  for (const f of files) {
    for (const dep of f.dependencies) {
      const target = byName.get(dep);
      const resolved = Boolean(target);
      edges.push({ fromId: f.id, toName: dep, resolved });
      if (resolved && target) {
        dependentsCountMap.set(target.name, (dependentsCountMap.get(target.name) ?? 0) + 1);
      } else {
        missingDependencies.push({ fileName: f.name, missingDep: dep });
      }
    }
  }

  const nodes: KnowledgeNode[] = files.map((f) => ({
    id: f.id,
    name: f.name,
    ext: f.ext,
    folder: f.folder,
    dependentsCount: dependentsCountMap.get(f.name) ?? 0,
    missingDependencies: f.dependencies.filter((d) => !byName.has(d)),
  }));

  const orphanFiles = nodes
    .filter((n) => n.dependentsCount === 0 && (files.find((f) => f.id === n.id)?.dependencies.length ?? 0) === 0)
    .map((n) => n.name);

  const duplicateHashes = Array.from(hashGroups.entries())
    .filter(([, names]) => names.length > 1)
    .map(([hash, fileNames]) => ({ hash, files: fileNames }));

  return {
    nodes,
    edges,
    missingDependencies,
    orphanFiles,
    duplicateHashes,
  };
}

export function getImpactedFiles(files: VirtualNexusFile[], targetFileName: string): string[] {
  const impacted = new Set<string>();
  const queue = [targetFileName];

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const f of files) {
      if (f.dependencies.includes(current) && !impacted.has(f.name)) {
        impacted.add(f.name);
        queue.push(f.name);
      }
    }
  }

  return Array.from(impacted);
}
