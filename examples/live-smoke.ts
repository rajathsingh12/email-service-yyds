import "../dev/load-env";

import {
  getAddressPrefix,
  getJwtAuth,
  getRequiredLiveAuth,
  getTempAuth,
  getTestDomain,
  getWebhookUrl,
} from "../dev/live-config";
import { YydsMailClient } from "../src";

async function main() {
  const auth = getRequiredLiveAuth();
  const authClient = new YydsMailClient({ auth });
  const jwtAuth = getJwtAuth();
  const webhookUrl = getWebhookUrl();
  const tempAuth = getTempAuth();

  console.log("Running public endpoint smoke...");
  const domains = await authClient.public.domains();
  const plans = await authClient.public.plans();
  const pricing = await authClient.public.pricing();
  const stats = await authClient.public.stats();
  const webhooks = await authClient.webhooks.list();

  console.log({
    domainCount: Array.isArray(domains) ? domains.length : null,
    planCount: Array.isArray(plans) ? plans.length : null,
    pricingType: typeof pricing,
    statsType: typeof stats,
    webhookCount: Array.isArray(webhooks) ? webhooks.length : null,
  });

  const chosenDomain =
    getTestDomain() ??
    (Array.isArray(domains)
      ? domains.find(
          (domain) =>
            typeof domain.domain === "string" && domain.domain.length > 0,
        )?.domain
      : undefined);

  if (chosenDomain) {
    const suffix = Date.now().toString(36);
    const created = await authClient.accounts.createTemporary({
      address: `${getAddressPrefix()}-${suffix}`,
      domain: chosenDomain,
    });

    console.log("Temporary inbox create response:", created);
  } else {
    console.log("Skipping createTemporary smoke because no usable domain was found.");
  }

  if (webhookUrl && jwtAuth) {
    const jwtClient = new YydsMailClient({ auth: jwtAuth });
    const createdWebhook = await jwtClient.webhooks.create({ url: webhookUrl });
    console.log("Webhook create response:", createdWebhook);

    if (typeof createdWebhook.id === "string" && createdWebhook.id.length > 0) {
      await jwtClient.webhooks.delete(createdWebhook.id);
      console.log("Webhook cleanup complete:", createdWebhook.id);
    }
  } else {
    console.log(
      "Skipping webhook create smoke because YYDS_WEBHOOK_URL or YYDS_JWT is not set.",
    );
  }

  if (tempAuth) {
    const tempClient = new YydsMailClient({ auth: tempAuth });
    const me = await tempClient.accounts.me();
    console.log("Temp token account response:", me);

    if (typeof me.address === "string" && me.address.length > 0) {
      const messages = await tempClient.messages.list({ address: me.address });
      console.log("Temp inbox messages response:", messages);
    } else {
      console.log("Skipping temp inbox message list because me.address is missing.");
    }
  } else {
    console.log("Skipping temp-token smoke because YYDS_TEMP_TOKEN is not set.");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
