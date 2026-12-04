import assert from "node:assert/strict";
import test from "node:test";
import { extractAddresses, resolveInboundRecipients } from "../workers/lib/inbound-recipients.ts";

test("falls back to envelopeTo when the To header is missing or Undisclosed recipients", () => {
	assert.deepEqual(
		resolveInboundRecipients(undefined, "admin@example.com", ["example.com"]),
		{ allRecipients: [], candidates: ["admin@example.com"] },
	);
	assert.deepEqual(
		resolveInboundRecipients([{ group: [] }], "ADMIN@example.com ", ["example.com"]),
		{ allRecipients: [], candidates: ["admin@example.com"] },
	);
});

test("flattens RFC 5322 group addresses and puts envelopeTo first without duplicates", () => {
	assert.deepEqual(
		extractAddresses([
			{ address: "Alice@Example.org" },
			{ group: [{ address: "Bob@example.com" }, { address: "" }] },
		]),
		["alice@example.org", "bob@example.com"],
	);
	assert.deepEqual(
		resolveInboundRecipients(
			[{ address: "user@gmail.com" }, { address: "admin@example.com" }],
			"admin@example.com",
			["example.com"],
		),
		{
			allRecipients: ["user@gmail.com", "admin@example.com"],
			candidates: ["admin@example.com"],
		},
	);
});

test("returns empty candidates only when both To header and envelopeTo are absent", () => {
	assert.deepEqual(
		resolveInboundRecipients([], undefined, ["example.com"]),
		{ allRecipients: [], candidates: [] },
	);
	assert.deepEqual(
		resolveInboundRecipients([{ group: [] }], "  ", ["example.com"]),
		{ allRecipients: [], candidates: [] },
	);
});
