import "../dev/load-env";

import { YydsMailClient } from "../src";

const client = new YydsMailClient({
  auth: { type: "apiKey", apiKey: process.env.YYDS_API_KEY ?? "" },
});

async function main() {
  const domains = await client.public.domains();
  const webhooks = await client.webhooks.list();

  console.log({ domains, webhooks });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
