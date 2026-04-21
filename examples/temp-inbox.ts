import "../dev/load-env";

import { YydsMailClient } from "../src";

const client = new YydsMailClient({
  auth: {
    type: "tempToken",
    token: process.env.YYDS_TEMP_TOKEN ?? "",
    refreshTempToken: async () => {
      const address = process.env.YYDS_TEMP_ADDRESS ?? "";
      const refreshClient = new YydsMailClient({
        auth: { type: "tempToken", token: process.env.YYDS_TEMP_TOKEN ?? "" },
      });

      const refreshed = await refreshClient.accounts.refreshTempToken(address);
      return String(refreshed.token ?? "");
    },
  },
});

async function main() {
  const me = await client.accounts.me();
  const messages = await client.messages.list({
    address: String(me.address ?? ""),
  });

  console.log({ me, messages });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
