// Copyright (c) 2026 Cloudflare, Inc.
// Licensed under the Apache 2.0 license found in the LICENSE file or at:
//     https://opensource.org/licenses/Apache-2.0

export interface ParsedAddress {
	address?: string;
	group?: { address?: string }[];
}

/**
 * Extract lowercased addresses from a PostalMime address list (To/Cc/Bcc),
 * flattening any RFC 5322 address groups (e.g. `Undisclosed recipients:;`).
 */
export function extractAddresses(list: ParsedAddress[] | undefined): string[] {
	const result: string[] = [];
	for (const entry of list ?? []) {
		if (entry.address) {
			const normalized = entry.address.trim().toLowerCase();
			if (normalized) result.push(normalized);
		} else if (entry.group?.length) {
			for (const member of entry.group) {
				if (member.address) {
					const normalized = member.address.trim().toLowerCase();
					if (normalized) result.push(normalized);
				}
			}
		}
	}
	return result;
}

/**
 * Resolve ordered mailbox candidates for an inbound email.
 * The envelope recipient (`event.to`) always comes first because BCC mail
 * (empty or `Undisclosed recipients:;` To header) and auto-forwarded mail
 * may not list our mailbox in the To header.
 */
export function resolveInboundRecipients(
	parsedTo: ParsedAddress[] | undefined,
	envelopeTo: string | undefined,
	domains: string[],
): { allRecipients: string[]; candidates: string[] } {
	const allRecipients = extractAddresses(parsedTo);
	const domainRecipients = allRecipients.filter((addr) => {
		const domain = addr.split("@")[1];
		return Boolean(domain && domains.includes(domain));
	});
	const envTo = envelopeTo?.trim().toLowerCase() || undefined;
	const headerCandidates = domainRecipients.length > 0 ? domainRecipients : allRecipients;
	const candidates = [
		...(envTo ? [envTo] : []),
		...headerCandidates.filter((a) => a !== envTo),
	];
	return { allRecipients, candidates };
}
