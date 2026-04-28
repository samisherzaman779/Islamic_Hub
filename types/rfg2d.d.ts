declare module "rfg2d" {
  import type { ComponentType, RefAttributes } from "react";
  interface ForceGraphMethods {
    centerAt?: (x?: number, y?: number, ms?: number) => unknown;
    zoomToFit?: (ms?: number, padding?: number, filter?: (n: object) => boolean) => unknown;
  }
  const ForceGraph2D: ComponentType<Record<string, unknown> & RefAttributes<ForceGraphMethods>>;
  export default ForceGraph2D;
}
