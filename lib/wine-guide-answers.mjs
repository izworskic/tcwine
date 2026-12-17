// Guide suggestions are independent of live opening hours, tasting flights and seat availability.
export const guidePairs = {
  sparkling: ["mawby", "laurentide-winery"],
  riesling: ["chateau-grand-traverse", "chateau-chantal"],
  gewurztraminer: ["chateau-grand-traverse", "brys-estate"],
};

export function matchesGuide(venue, intent) {
  if (intent === "sparkling") return venue.tags?.includes("sparkling") === true;
  if (intent === "riesling") return venue.varietals?.includes("Riesling") === true;
  if (intent === "gewurztraminer") return venue.varietals?.includes("Gewürztraminer") === true;
  return true;
}

// Only describe what's visible to visitors. A wine trail loop name can contain “Bay”.
export const viewpointNotes = {
  blustone: "Look out across vineyard rows from inside the tasting room through floor-to-ceiling windows.",
  "chateau-fontaine": "Sit with a glass overlooking the estate’s original vineyard.",
  "brys-estate": "The seasonal upper deck looks over the vines toward East Grand Traverse Bay.",
  "chateau-chantal": "The East Terrace overlooks the vineyard and East Grand Traverse Bay.",
};

export function hasVisitorView(venue) {
  return venue.category === "winery" && (
    Object.hasOwn(viewpointNotes, venue.id) ||
    /\b(views?|overlook|sunset)\b/i.test(venue.note || "")
  );
}
