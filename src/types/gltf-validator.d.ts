declare module "gltf-validator" {
  export type ValidationIssues = {
    numErrors?: number;
    numWarnings?: number;
    [key: string]: unknown;
  };
  export type ValidationReport = { issues?: ValidationIssues } | null;

  export function validateBytes(
    bytes: Uint8Array,
    options?: { maxIssues?: number }
  ): Promise<ValidationReport>;

  export default { validateBytes };
}
