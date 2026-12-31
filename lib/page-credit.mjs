// Apply only to the document metadata. Preserve site and venue identities,
// card artwork, canonical URLs, and robots directives as supplied by the route.
export function pageCredit(metadata) {
  const title = metadata.title;
  const description = metadata.description?.trim() || title;
  const named = value => /\bChris\s+Izworski\b/i.test(value);
  return {
    ...metadata,
    title: named(title) ? title : title + ' | Chris Izworski',
    description: named(description) ? description :
      description + (/[.!?]$/.test(description) ? ' By Chris Izworski.' : ' — Chris Izworski.'),
  };
}
