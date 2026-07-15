declare module "dagre" {
  export interface DagreNode {
    x: number;
    y: number;
    width: number;
    height: number;
  }

  export interface DagreEdge {
    points?: { x: number; y: number }[];
  }

  export namespace graphlib {
    class Graph {
      constructor(options?: { multigraph?: boolean; compound?: boolean });
      setGraph(config: { rankdir?: string; nodesep?: number; ranksep?: number; marginx?: number; marginy?: number; [key: string]: unknown }): void;
      setDefaultNodeLabel(label: unknown): void;
      setDefaultEdgeLabel(label: unknown): void;
      setNode(id: string, options: { width?: number; height?: number; [key: string]: unknown }): void;
      setEdge(from: string, to: string, options?: { [key: string]: unknown }): void;
      graph(): { width?: number; height?: number; [key: string]: unknown };
      node(id: string): DagreNode & { [key: string]: unknown };
      edge(edgeObj: { v: string; w: string; name?: string }): DagreEdge;
      nodes(): string[];
      edges(): { v: string; w: string; name?: string }[];
    }
  }

  export function layout(graph: graphlib.Graph): graphlib.Graph;
  export default { graphlib, layout };
}
