// Minimal type for the Workers runtime module used by worker/index.ts (avoids a types dependency).
declare module "cloudflare:email" {
  export class EmailMessage {
    constructor(from: string, to: string, raw: string)
  }
}
