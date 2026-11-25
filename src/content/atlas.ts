// Maps & Timelines content. Geographic points use approximate modern coordinates of the ancient sites;
// the map is an AI-generated illustration (coastlines are artistic), markers are placed by hand on it, and route lines are straight connectors, not surveyed roads.
import { R, type Ref } from "@/lib/refs";

export type Certainty = "identified" | "approximate" | "region";
export interface Place { id: string; name: string; lat: number; lon: number; certainty: Certainty; ref: Ref; note: string; modern?: string }

export const ACTS16_PLACES: Place[] = [
  { id: "derbe", name: "Derbe", lat: 37.35, lon: 33.2, certainty: "approximate", ref: R("Acts 16:1"), modern: "near Kerti Hüyük / Ekinözü, Turkey (identification debated)", note: "Paul’s route begins in the cities of Derbe and Lystra." },
  { id: "lystra", name: "Lystra", lat: 37.58, lon: 32.45, certainty: "approximate", ref: R("Acts 16:1-5"), modern: "near Hatunsaray, Turkey", note: "Paul meets Timothy and the churches are strengthened." },
  { id: "phrygia", name: "Phrygia and Galatia (region)", lat: 38.7, lon: 30.5, certainty: "region", ref: R("Acts 16:6"), note: "They pass through the region but are kept from speaking the word in Asia. The marker is the center of an area, not a city." },
  { id: "mysia", name: "Mysia (region)", lat: 39.7, lon: 28.0, certainty: "region", ref: R("Acts 16:7-8"), note: "They come to Mysia and try to enter Bithynia, but the Spirit of Jesus does not allow it. Region marker only." },
  { id: "troas", name: "Troas", lat: 39.76, lon: 26.14, certainty: "identified", ref: R("Acts 16:8-11"), modern: "Alexandria Troas, near Dalyan, Turkey", note: "Paul sees a vision of a man of Macedonia and the party sails for Macedonia." },
  { id: "samothrace", name: "Samothrace", lat: 40.49, lon: 25.52, certainty: "identified", ref: R("Acts 16:11"), modern: "Samothrace island, Greece", note: "The text says they ran a straight course to Samothrace and reached Neapolis the next day." },
  { id: "neapolis", name: "Neapolis", lat: 40.94, lon: 24.41, certainty: "identified", ref: R("Acts 16:11"), modern: "Kavala, Greece", note: "The port where they land in Macedonia." },
  { id: "philippi", name: "Philippi", lat: 41.01, lon: 24.29, certainty: "identified", ref: R("Acts 16:12-40"), modern: "near Krinides, Greece", note: "A leading city of the district and a Roman colony; the events with Lydia, the slave girl, and the jailer take place here." },
];
export const ACTS16_ROUTE = ["derbe", "lystra", "phrygia", "mysia", "troas", "samothrace", "neapolis", "philippi"];
export const ACTS16_SOURCES = [
  "Route stops come from the text of Acts 16:1–12; the order is the order in the passage.",
  "The background is an illustrated map generated for this app; its coastlines are artistic, so markers are placed by hand against recognisable features (Thasos, Samothrace, the Dardanelles, Lake Tuz) and are approximate.",
  "The exact road between regions in 16:6–8 is not stated in the text; the dotted line joins the stops in order and is not a surveyed route.",
];

export interface TimelineEntry { id: string; who: string; what: string; ref: Ref; story?: Ref }
/** Narrative order of Hebrews 11 — an ordering by the chapter itself, with no dates asserted. */
export const HEB11_TIMELINE: TimelineEntry[] = [
  { id: "t3", who: "Creation", what: "By faith we understand the universe was framed by God’s word.", ref: R("Hebrews 11:3"), story: R("Genesis 1:1-3") },
  { id: "t4", who: "Abel", what: "Offered a more excellent sacrifice.", ref: R("Hebrews 11:4"), story: R("Genesis 4:3-10") },
  { id: "t5", who: "Enoch", what: "Taken away so that he would not see death.", ref: R("Hebrews 11:5-6"), story: R("Genesis 5:21-24") },
  { id: "t7", who: "Noah", what: "Prepared an ark when warned about things not yet seen.", ref: R("Hebrews 11:7"), story: R("Genesis 6:13-22") },
  { id: "t8", who: "Abraham", what: "Obeyed the call and went out not knowing where.", ref: R("Hebrews 11:8-10"), story: R("Genesis 12:1-4") },
  { id: "t11", who: "Sarah", what: "Received power to conceive, counting the promiser faithful.", ref: R("Hebrews 11:11-12"), story: R("Genesis 21:1-7") },
  { id: "t13", who: "The patriarchs", what: "Lived as strangers and pilgrims, looking for a better country.", ref: R("Hebrews 11:13-16"), story: R("Genesis 23:4") },
  { id: "t17", who: "Abraham and Isaac", what: "Abraham offered Isaac, reasoning that God could raise the dead.", ref: R("Hebrews 11:17-19"), story: R("Genesis 22:1-14") },
  { id: "t20", who: "Isaac, Jacob, Joseph", what: "Each blessed or gave instructions looking beyond their lifetimes.", ref: R("Hebrews 11:20-22"), story: R("Genesis 50:24-25") },
  { id: "t23", who: "Moses and his parents", what: "A hidden child; a choice to share the people’s hardship.", ref: R("Hebrews 11:23-28"), story: R("Exodus 2:1-10") },
  { id: "t29", who: "The Red Sea", what: "The people passed through as on dry land.", ref: R("Hebrews 11:29"), story: R("Exodus 14:21-31") },
  { id: "t30", who: "Jericho and Rahab", what: "The walls fell; Rahab welcomed the spies.", ref: R("Hebrews 11:30-31"), story: R("Joshua 6:20-25") },
  { id: "t32", who: "Judges, kings, prophets", what: "A summary of deliverances and sufferings.", ref: R("Hebrews 11:32-38"), story: R("Daniel 6:16-23") },
  { id: "t39", who: "All of them", what: "Approved through faith, yet the promise is not complete without us.", ref: R("Hebrews 11:39-40"), story: R("Hebrews 12:1-2") },
];

/**
 * Marker positions on the illustrated map (public/art/acts16-map.webp, generated with grok-imagine-image-2.0),
 * as % of width / height. Placed by hand against the painted coastlines (Thasos, Samothrace, the Dardanelles,
 * Lake Tuz), so they are approximate; the coordinates above remain the reference positions.
 */
export const ACTS16_MAP_POS: Record<string, { x: number; y: number; label?: "left" | "right" | "below" }> = {
  philippi: { x: 25.7, y: 17.2, label: "left" },
  neapolis: { x: 28.3, y: 21.4, label: "below" },
  samothrace: { x: 34.6, y: 27.5, label: "right" },
  troas: { x: 38.7, y: 36.6, label: "left" },
  mysia: { x: 46.5, y: 40.4, label: "right" },
  phrygia: { x: 65.7, y: 45.5, label: "right" },
  lystra: { x: 77.1, y: 60.0, label: "left" },
  derbe: { x: 81.7, y: 63.1, label: "right" },
};
export const ACTS16_MAP_IMAGE = { src: "/art/acts16-map.webp", width: 2400, height: 1350, credit: "Illustrated map generated with xAI grok-imagine-image-2.0; coastlines are artistic, marker placements approximate." };
