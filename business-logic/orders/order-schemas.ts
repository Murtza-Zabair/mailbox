import { z } from "zod";

export const mailProviderSchema = z.enum(["GOOGLE", "MICROSOFT"]);

function normalizeDomain(domain: string) {
  return domain.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0].replace(/\.$/, "");
}

const domainPattern = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/;

export const createOrderSchema = z.object({
  domain: z.string().transform(normalizeDomain).refine((domain) => domainPattern.test(domain), {
    message: "Enter a valid domain such as example.com.",
  }),
  provider: mailProviderSchema,
  mailboxCount: z.number().int().min(1).max(50),
});

export type CreateOrderInput = z.output<typeof createOrderSchema>;
