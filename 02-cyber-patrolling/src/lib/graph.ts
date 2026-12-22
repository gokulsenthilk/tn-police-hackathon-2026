import type { GraphEdge, GraphNode, TriageRecord } from "./types";

export function buildGraph(records: TriageRecord[]): {
  nodes: GraphNode[];
  edges: GraphEdge[];
  clusters: { id: string; label: string; members: string[] }[];
} {
  const nodes = new Map<string, GraphNode>();
  const edges: GraphEdge[] = [];
  const parent = new Map<string, string>();

  const find = (id: string): string => {
    const current = parent.get(id) ?? id;
    if (current === id) return id;
    const root = find(current);
    parent.set(id, root);
    return root;
  };
  const union = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };

  const addNode = (node: GraphNode) => {
    if (!nodes.has(node.id)) nodes.set(node.id, node);
    if (!parent.has(node.id)) parent.set(node.id, node.id);
  };

  for (const record of records) {
    const domainId = `domain:${record.domain}`;
    addNode({
      id: domainId,
      label: record.domain,
      kind: "domain",
      clusterId: domainId,
      risk: record.risk.riskLevel,
    });

    if (record.enrichment.ip && record.enrichment.ip !== "Unresolved") {
      const ipId = `ip:${record.enrichment.ip}`;
      addNode({ id: ipId, label: record.enrichment.ip, kind: "ip", clusterId: ipId });
      edges.push({ id: `${domainId}-${ipId}`, source: domainId, target: ipId, relation: "resolves_to" });
      union(domainId, ipId);
    }
    for (const ns of record.enrichment.nameservers) {
      const nsId = `ns:${ns}`;
      addNode({ id: nsId, label: ns, kind: "nameserver", clusterId: nsId });
      edges.push({ id: `${domainId}-${nsId}`, source: domainId, target: nsId, relation: "nameserver" });
      union(domainId, nsId);
    }
    if (record.enrichment.tlsSerial && record.enrichment.tlsSerial !== "Unavailable") {
      const certId = `cert:${record.enrichment.tlsSerial}`;
      addNode({
        id: certId,
        label: record.enrichment.tlsSerial,
        kind: "certificate",
        clusterId: certId,
      });
      edges.push({ id: `${domainId}-${certId}`, source: domainId, target: certId, relation: "certificate" });
      union(domainId, certId);
    }
    if (record.inspection.finalUrl && record.inspection.finalUrl !== record.inspection.originalUrl) {
      try {
        const host = new URL(record.inspection.finalUrl).hostname;
        const redirectId = `redirect:${host}`;
        addNode({ id: redirectId, label: host, kind: "redirect", clusterId: redirectId });
        edges.push({
          id: `${domainId}-${redirectId}`,
          source: domainId,
          target: redirectId,
          relation: "redirects_to",
        });
        union(domainId, redirectId);
      } catch {
        // ignore malformed fixture URLs
      }
    }
    for (const upi of record.payment.upiIds) {
      const upiId = `upi:${upi}`;
      addNode({ id: upiId, label: upi, kind: "upi", clusterId: upiId });
      edges.push({ id: `${domainId}-${upiId}`, source: domainId, target: upiId, relation: "pays_to" });
      union(domainId, upiId);
    }
  }

  const clusters = new Map<string, string[]>();
  for (const node of nodes.values()) {
    const root = find(node.id);
    node.clusterId = root;
    const list = clusters.get(root) ?? [];
    list.push(node.label);
    clusters.set(root, list);
  }

  const uniqueEdges = [...new Map(edges.map((edge) => [edge.id, edge])).values()];
  return {
    nodes: [...nodes.values()],
    edges: uniqueEdges,
    clusters: [...clusters.entries()]
      .filter(([, members]) => members.length > 1)
      .map(([id, members], index) => ({
        id,
        label: `Cluster ${index + 1}`,
        members,
      })),
  };
}
