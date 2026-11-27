import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";

export type MailProviderName = "GOOGLE" | "MICROSOFT";

export type ProvisionMailboxResult =
  | { success: true; providerMailboxId: string }
  | { success: false; errorMessage: string };

export interface MailboxProvider {
  provisionMailbox(input: { mailboxId: string; email: string }): Promise<ProvisionMailboxResult>;
}

const PROVISIONING_DELAY_MS = 2_000;
const FAILURE_RATE = 0.2;

async function provisionMockMailbox(
  provider: MailProviderName,
  input: { mailboxId: string; email: string },
): Promise<ProvisionMailboxResult> {
  const existingMailbox = await prisma.mailbox.findFirst({
    where: {
      email: input.email,
      NOT: { id: input.mailboxId },
    },
  });

  if (existingMailbox) {
    return {
      success: false,
      errorMessage: `${input.email} is already occupied.`,
    };
  }

  await new Promise((resolve) => setTimeout(resolve, PROVISIONING_DELAY_MS));

  if (Math.random() < FAILURE_RATE) {
    return {
      success: false,
      errorMessage: `${provider} could not provision ${input.email}.`,
    };
  }

  return {
    success: true,
    providerMailboxId: `${provider.toLowerCase()}-${randomUUID()}`,
  };
}

class GoogleMailboxProvider implements MailboxProvider {
  provisionMailbox(input: { mailboxId: string; email: string }) {
    return provisionMockMailbox("GOOGLE", input);
  }
}

class MicrosoftMailboxProvider implements MailboxProvider {
  provisionMailbox(input: { mailboxId: string; email: string }) {
    return provisionMockMailbox("MICROSOFT", input);
  }
}

const providers: Record<MailProviderName, MailboxProvider> = {
  GOOGLE: new GoogleMailboxProvider(),
  MICROSOFT: new MicrosoftMailboxProvider(),
};

export function getMailboxProvider(provider: MailProviderName) {
  return providers[provider];
}
